const prisma = require('../config/database');
const { client: redisClient } = require('../config/redis');
const { generateAIFeedback, generateAIHint } = require('../config/groq');
const {EmailHelper} =  require('../helpers/emailHelper')

class SubmissionService {
  async submitQuizWithAI(submissionData) {
    const { quizId, responses, userId } = submissionData;

    //  Process + write to DB (truth source)
    const submissionResult = await this.processSubmission(quizId, responses, userId);

    //  Invalidate Redis cache for this user/quiz
    await this.clearUserCache(userId, quizId);

    return submissionResult;
  }

  async processSubmission(quizId, responses, userId) {
    // Get quiz with questions
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: { include: { options: true } }
      }
    });

    if (!quiz) throw new Error('Quiz not found');

    // Existing submissions for attempt #
    const existingSubmissions = await prisma.submission.findMany({ where: { quizId, userId } });
    const attemptNumber = existingSubmissions.length + 1;

    // Scoring
    let score = 0;
    const incorrectAnswers = [];
    const submissionAnswers = [];
    const detailedResults = [];

    for (const response of responses) {
      const question = quiz.questions.find(q => q.id === response.questionId);
      if (!question) continue;

      const isCorrect = question.correctAnswer === response.userResponse;
      if (isCorrect) {
        score++;
      } else {
        incorrectAnswers.push({
          questionText: question.questionText,
          userAnswer: response.userResponse,
          correctAnswer: question.correctAnswer
        });
      }

      submissionAnswers.push({
        questionId: response.questionId,
        userResponse: response.userResponse,
        isCorrect
      });

      detailedResults.push({
        questionId: response.questionId,
        questionText: question.questionText,
        userResponse: response.userResponse,
        correctAnswer: question.correctAnswer,
        isCorrect,
        difficulty: question.difficulty
      });
    }

    // AI Feedback + Evaluation
    let aiFeedback = null;
    let aiEvaluation = null;
    try {
      aiFeedback = await generateAIFeedback(
        score,
        quiz.maxScore,
        quiz.subject,
        quiz.grade,
        incorrectAnswers,
        detailedResults
      );

      aiEvaluation = await this.generateAIEvaluation(
        score,
        quiz.maxScore,
        detailedResults,
        quiz.subject,
        quiz.grade
      );
    } catch (err) {
      console.error('AI feedback failed:', err);
    }

    // Save submission in DB
    const submission = await prisma.$transaction(async (tx) => {
      const newSubmission = await tx.submission.create({
        data: {
          quizId,
          userId,
          attemptNumber,
          score,
          maxScore: quiz.maxScore,
          completedAt: new Date(),
          aiFeedback
        }
      });

      await tx.submissionAnswer.createMany({
        data: submissionAnswers.map(answer => ({
          submissionId: newSubmission.id,
          ...answer
        }))
      });

      return newSubmission;
    });

    // Update leaderboard
    await this.updateLeaderboard(userId, quiz.subject, quiz.grade, score);

     const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true, email: true }
      });

      const emailHelper = new EmailHelper();
      emailHelper.sendQuizResultEmail(
        user.email,
        user.username,
        ` ${quiz.subject} `,
        score,
        quiz.maxScore
      );

      
    return {
    submission: await this.getSubmissionById(submission.id), //  cached version
      aiEvaluation,
      score,
      maxScore: quiz.maxScore,
      percentage: Math.round((score / quiz.maxScore) * 100),
      detailedResults
    };
  }

  // Cached Submission Fetch
  async getSubmissionById(id) {
    const cacheKey = `submission:${id}`;

    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (err) {
      console.error("Redis read error:", err);
    }

    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        quiz: { select: { subject: true, grade: true, difficulty: true, totalQuestions: true } },
        user: { select: { username: true } },
        answers: {
          include: {
            question: { select: { questionText: true, correctAnswer: true, difficulty: true } }
          }
        }
      }
    });

    if (!submission) throw new Error("Submission not found");

    try {
      await redisClient.setEx(cacheKey, 600, JSON.stringify(submission)); // cache 10 min
    } catch (err) {
      console.error("Redis set error:", err);
    }

    return submission;
  }

  // Cached Quiz History
  async getQuizHistory(userId, filters = {}) {
    const cacheKey = `history:${userId}:${JSON.stringify(filters)}`;

    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (err) {
      console.error("Redis read error:", err);
    }

    // Build where clause
    const { grade, subject, minScore, maxScore, from, to, difficulty, limit = 20, offset = 0 } = filters;

    const where = { userId, completedAt: { not: null } };
    const quizWhere = {};
    if (grade) quizWhere.grade = parseInt(grade);
    if (subject) quizWhere.subject = subject;
    if (difficulty) quizWhere.difficulty = difficulty;
    if (Object.keys(quizWhere).length > 0) where.quiz = quizWhere;

    if (minScore !== undefined || maxScore !== undefined) {
      where.score = {};
      if (minScore !== undefined) where.score.gte = parseInt(minScore);
      if (maxScore !== undefined) where.score.lte = parseInt(maxScore);
    }

    if (from || to) {
      where.completedAt = {};
      if (from) {
        const [day, month, year] = from.split('/');
        where.completedAt.gte = new Date(year, month - 1, day);
      }
      if (to) {
        const [day, month, year] = to.split('/');
        where.completedAt.lte = new Date(year, month - 1, day, 23, 59, 59);
      }
    }

    const [submissions, totalCount] = await Promise.all([
      prisma.submission.findMany({
        where,
        include: {
          quiz: { select: { subject: true, grade: true, difficulty: true, totalQuestions: true } }
        },
        orderBy: { completedAt: 'desc' },
        take: parseInt(limit),
        skip: parseInt(offset)
      }),
      prisma.submission.count({ where })
    ]);

    const stats = await this.calculateHistoryStats(userId, where);

    const result = {
      submissions,
      pagination: {
        total: totalCount,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: totalCount > parseInt(offset) + parseInt(limit)
      },
      stats
    };

    try {
      await redisClient.setEx(cacheKey, 600, JSON.stringify(result));
    } catch (err) {
      console.error("Redis set error:", err);
    }

    return result;
  }

  // Clear cache when new submission
  async clearUserCache(userId, quizId) {
    try {
      const keys = await redisClient.keys(`history:${userId}*`);
      if (keys.length > 0) await redisClient.del(keys);
      await redisClient.del(`submission:${quizId}`);
    } catch (err) {
      console.error("Redis clear error:", err);
    }
  }

  // ---- Other unchanged helper methods ----
  async generateAIEvaluation(score, maxScore, detailedResults, subject, grade) {
    const percentage = Math.round((score / maxScore) * 100);
    const incorrectByDifficulty = {
      EASY: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'EASY').length,
      MEDIUM: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'MEDIUM').length,
      HARD: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'HARD').length
    };

    return {
      overallPerformance: this.getPerformanceLevel(percentage),
      strengths: this.identifyStrengths(detailedResults),
      weaknesses: this.identifyWeaknesses(detailedResults),
      incorrectByDifficulty,
      recommendations: this.generateRecommendations(percentage, incorrectByDifficulty, subject),
      nextDifficultyLevel: this.suggestNextDifficulty(percentage, incorrectByDifficulty)
    };
  }

  getPerformanceLevel(percentage) {
    if (percentage >= 90) return 'EXCELLENT';
    if (percentage >= 80) return 'GOOD';
    if (percentage >= 70) return 'AVERAGE';
    if (percentage >= 60) return 'BELOW_AVERAGE';
    return 'NEEDS_IMPROVEMENT';
  }

  identifyStrengths(detailedResults) {
    const correctByDifficulty = {
      EASY: detailedResults.filter(r => r.isCorrect && r.difficulty === 'EASY').length,
      MEDIUM: detailedResults.filter(r => r.isCorrect && r.difficulty === 'MEDIUM').length,
      HARD: detailedResults.filter(r => r.isCorrect && r.difficulty === 'HARD').length
    };

    const strengths = [];
    if (correctByDifficulty.HARD > 0) strengths.push('Complex problem solving');
    if (correctByDifficulty.MEDIUM > 0) strengths.push('Intermediate concepts');
    if (correctByDifficulty.EASY > 0) strengths.push('Basic fundamentals');

    return strengths;
  }

  identifyWeaknesses(detailedResults) {
    const incorrectByDifficulty = {
      EASY: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'EASY').length,
      MEDIUM: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'MEDIUM').length,
      HARD: detailedResults.filter(r => !r.isCorrect && r.difficulty === 'HARD').length
    };

    const weaknesses = [];
    if (incorrectByDifficulty.EASY > 0) weaknesses.push('Basic concepts need review');
    if (incorrectByDifficulty.MEDIUM > 0) weaknesses.push('Intermediate topics need practice');
    if (incorrectByDifficulty.HARD > 0) weaknesses.push('Advanced concepts need more study');

    return weaknesses;
  }

  generateRecommendations(percentage, incorrectByDifficulty, subject) {
    const recommendations = [];
    if (percentage < 70) recommendations.push(`Review fundamental ${subject} concepts`);
    if (incorrectByDifficulty.EASY > 0) recommendations.push('Focus on basic problem-solving techniques');
    if (incorrectByDifficulty.MEDIUM > 0) recommendations.push('Practice intermediate-level problems');
    if (incorrectByDifficulty.HARD > 0) recommendations.push('Challenge yourself with advanced topics');
    if (percentage >= 80) recommendations.push('Try more challenging questions to advance further');
    return recommendations;
  }

  suggestNextDifficulty(percentage, incorrectByDifficulty) {
    if (percentage >= 85 && incorrectByDifficulty.HARD === 0) return 'HARD';
    if (percentage >= 70 && incorrectByDifficulty.MEDIUM <= 1) return 'MEDIUM';
    return 'EASY';
  }

  async calculateHistoryStats(userId, baseWhere) {
    const submissions = await prisma.submission.findMany({
      where: baseWhere,
      include: { quiz: { select: { subject: true, grade: true, difficulty: true } } }
    });

    if (submissions.length === 0) {
      return {
        totalAttempts: 0,
        averageScore: 0,
        bestScore: 0,
        subjectBreakdown: {},
        difficultyBreakdown: {}
      };
    }

    const totalAttempts = submissions.length;
    const averageScore = Math.round(
      submissions.reduce((sum, sub) => sum + (sub.score / sub.maxScore), 0) / totalAttempts * 100
    );
    const bestScore = Math.max(...submissions.map(sub => Math.round((sub.score / sub.maxScore) * 100)));

    const subjectBreakdown = submissions.reduce((acc, sub) => {
      const subject = sub.quiz.subject;
      if (!acc[subject]) acc[subject] = { attempts: 0, averageScore: 0, scores: [] };
      acc[subject].attempts++;
      acc[subject].scores.push((sub.score / sub.maxScore) * 100);
      return acc;
    }, {});
    Object.keys(subjectBreakdown).forEach(s => {
      const scores = subjectBreakdown[s].scores;
      subjectBreakdown[s].averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      delete subjectBreakdown[s].scores;
    });

    const difficultyBreakdown = submissions.reduce((acc, sub) => {
      const d = sub.quiz.difficulty;
      if (!acc[d]) acc[d] = { attempts: 0, averageScore: 0, scores: [] };
      acc[d].attempts++;
      acc[d].scores.push((sub.score / sub.maxScore) * 100);
      return acc;
    }, {});
    Object.keys(difficultyBreakdown).forEach(d => {
      const scores = difficultyBreakdown[d].scores;
      difficultyBreakdown[d].averageScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      delete difficultyBreakdown[d].scores;
    });

    return { totalAttempts, averageScore, bestScore, subjectBreakdown, difficultyBreakdown };
  }

  async getAIHint(questionId) {
    const question = await prisma.question.findUnique({
      where: { id: questionId },
      select: { aiHint: true, questionText: true, correctAnswer: true }
    });

    if (!question) throw new Error('Question not found');

    if (question.aiHint) {
      return { hint: question.aiHint, questionText: question.questionText };
    }

    try {
      const hint = await generateAIHint(question.questionText, question.correctAnswer);
      await prisma.question.update({ where: { id: questionId }, data: { aiHint: hint } });
      return { hint, questionText: question.questionText };
    } catch (err) {
      console.error('AI hint failed:', err);
      return { hint: 'Think carefully about the key concepts.', questionText: question.questionText };
    }
  }

  async updateLeaderboard(userId, subject, grade, score) {
    try {
      await prisma.leaderboardEntry.upsert({
        where: { userId_subject_grade: { userId, subject, grade } },
        update: { bestScore: { set: score }, updatedAt: new Date() },
        create: { userId, subject, grade, bestScore: score }
      });
    } catch (err) {
      console.error('Leaderboard update failed:', err);
    }
  }
}

module.exports = new SubmissionService();
