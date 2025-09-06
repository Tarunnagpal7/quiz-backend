const prisma = require('../config/database');
const { generateQuizQuestions } = require('../config/groq');
const { client: redisClient } = require('../config/redis');

class QuizService {
  async generateAdaptiveQuiz(userId, quizData) {
    const { subject, grade, numQuestions, difficulty } = quizData;

    try {
      // Get user's performance history for adaptive difficulty
      const userPerformance = await this.getUserPerformanceLevel(userId, subject, grade);
      
      // Determine difficulty distribution based on user performance
      const difficultyDistribution = this.calculateDifficultyDistribution(
        userPerformance, 
        difficulty, 
        numQuestions
      );

      // Generate questions using AI with adaptive difficulty
      const aiQuestions = await generateQuizQuestions(
        subject, 
        grade, 
        difficultyDistribution, 
        numQuestions
      );
      
      if (!aiQuestions || aiQuestions.length === 0) {
        throw new Error('Failed to generate questions with AI');
      }

      // Create quiz with AI-generated questions
      const quiz = await prisma.$transaction(async (tx) => {
        const newQuiz = await tx.quiz.create({
          data: {
            createdBy: userId,
            subject,
            grade,
            difficulty: difficulty || userPerformance.recommendedDifficulty,
            totalQuestions: aiQuestions.length,
            maxScore: aiQuestions.length
          }
        });

        // Create questions and options
        for (const questionData of aiQuestions) {
          const question = await tx.question.create({
            data: {
              quizId: newQuiz.id,
              questionText: questionData.questionText,
              difficulty: questionData.difficulty || 'MEDIUM',
              correctAnswer: questionData.correctAnswer
            }
          });

          // Create options if provided
          if (questionData.options && questionData.options.length > 0) {
            await tx.questionOption.createMany({
              data: questionData.options.map(option => ({
                questionId: question.id,
                optionKey: option.key,
                optionText: option.text
              }))
            });
          }
        }

        return newQuiz;
      });

      // Clear cache
      await this.clearQuizCache();

      // Return quiz with adaptive info
      const fullQuiz = await this.getQuizById(quiz.id);
      
      return {
        quiz: fullQuiz,
        adaptiveInfo: {
          userPerformanceLevel: userPerformance.level,
          difficultyDistribution,
          recommendedDifficulty: userPerformance.recommendedDifficulty,
          basedOnAttempts: userPerformance.totalAttempts
        }
      };
    } catch (error) {
      console.error('Error generating adaptive quiz:', error);
      throw new Error('Failed to generate adaptive quiz');
    }
  }

  async getUserPerformanceLevel(userId, subject, grade) {
    // Get user's recent submissions for the subject and grade
    const recentSubmissions = await prisma.submission.findMany({
      where: {
        userId,
        quiz: {
          subject,
          grade
        },
        completedAt: {
          not: null
        }
      },
      include: {
        quiz: {
          select: {
            difficulty: true,
            maxScore: true
          }
        }
      },
      orderBy: {
        completedAt: 'desc'
      },
      take: 10 // Last 10 attempts
    });

    if (recentSubmissions.length === 0) {
      return {
        level: 'BEGINNER',
        averageScore: 0,
        recommendedDifficulty: 'EASY',
        totalAttempts: 0
      };
    }

    // Calculate performance metrics
    const totalAttempts = recentSubmissions.length;
    const averageScore = recentSubmissions.reduce((sum, sub) => {
      return sum + (sub.score / sub.maxScore);
    }, 0) / totalAttempts;

    // Determine performance level and recommended difficulty
    let level, recommendedDifficulty;
    
    if (averageScore >= 0.8) {
      level = 'ADVANCED';
      recommendedDifficulty = 'HARD';
    } else if (averageScore >= 0.6) {
      level = 'INTERMEDIATE';
      recommendedDifficulty = 'MEDIUM';
    } else {
      level = 'BEGINNER';
      recommendedDifficulty = 'EASY';
    }

    return {
      level,
      averageScore: Math.round(averageScore * 100),
      recommendedDifficulty,
      totalAttempts
    };
  }

  calculateDifficultyDistribution(userPerformance, requestedDifficulty, numQuestions) {
    // If difficulty is explicitly requested, use it
    if (requestedDifficulty) {
      return {
        difficulty: requestedDifficulty,
        distribution: {
          EASY: requestedDifficulty === 'EASY' ? numQuestions : 0,
          MEDIUM: requestedDifficulty === 'MEDIUM' ? numQuestions : 0,
          HARD: requestedDifficulty === 'HARD' ? numQuestions : 0
        }
      };
    }

    // Adaptive distribution based on user performance
    let easyCount, mediumCount, hardCount;
    
    switch (userPerformance.level) {
      case 'BEGINNER':
        easyCount = Math.ceil(numQuestions * 0.6);
        mediumCount = Math.floor(numQuestions * 0.4);
        hardCount = 0;
        break;
      case 'INTERMEDIATE':
        easyCount = Math.ceil(numQuestions * 0.3);
        mediumCount = Math.ceil(numQuestions * 0.5);
        hardCount = Math.floor(numQuestions * 0.2);
        break;
      case 'ADVANCED':
        easyCount = Math.floor(numQuestions * 0.2);
        mediumCount = Math.ceil(numQuestions * 0.4);
        hardCount = Math.ceil(numQuestions * 0.4);
        break;
      default:
        easyCount = mediumCount = hardCount = Math.ceil(numQuestions / 3);
    }

    // Ensure total equals numQuestions
    const total = easyCount + mediumCount + hardCount;
    if (total !== numQuestions) {
      const diff = numQuestions - total;
      mediumCount += diff;
    }

    return {
      difficulty: 'ADAPTIVE',
      distribution: {
        EASY: easyCount,
        MEDIUM: mediumCount,
        HARD: hardCount
      }
    };
  }
 
  async getQuizForTaking(id) {
    const quiz = await this.getQuizById(id);
    
    // Remove correct answers and hints for quiz taking
    const quizForTaking = {
      ...quiz,
      questions: quiz.questions.map(q => ({
        id: q.id,
        questionText: q.questionText,
        difficulty: q.difficulty,
        options: q.options
      }))
    };

    return quizForTaking;
  }

  async retryQuiz(quizId, userId) {
    // Verify quiz exists and user has attempted it before
    const existingSubmissions = await prisma.submission.findMany({
      where: {
        quizId,
        userId
      },
      orderBy: {
        attemptNumber: 'desc'
      },
      take: 1
    });

    if (existingSubmissions.length === 0) {
      throw new Error('No previous attempts found for this quiz');
    }

    // Get quiz for taking (without answers)
    const quiz = await this.getQuizForTaking(quizId);
    
    return {
      quiz,
      attemptNumber: existingSubmissions[0].attemptNumber + 1,
    };
  }

  async getQuizById(id) {
    const cacheKey = `quiz:${id}`;
    
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis get error:', error);
    }

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        creator: {
          select: { username: true }
        },
        questions: {
          include: {
            options: true
          }
        }
      }
    });

    if (!quiz) {
      throw new Error('Quiz not found');
    }

    // Cache for 10 minutes
    try {
      await redisClient.setEx(cacheKey, 600, JSON.stringify(quiz));
    } catch (error) {
      console.error('Redis set error:', error);
    }

    return quiz;
  }

  async clearQuizCache() {
    try {
      const keys = await redisClient.keys('quiz*');
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    } catch (error) {
      console.error('Error clearing quiz cache:', error);
    }
  }

  async getQuizzesByCreator(userId) {
    const quizzes = await prisma.quiz.findMany({
      where: { createdBy: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        subject: true,
        grade: true,
        difficulty: true,
        totalQuestions: true,
        maxScore: true,
        createdAt: true,
        _count: {
          select: { questions: true, submissions: true }
        }
      }
    });
    return quizzes;
  }
}

module.exports = new QuizService();