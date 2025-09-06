const prisma = require('../config/database');
const { client: redisClient } = require('../config/redis');

class LeaderboardService {
  async getLeaderboard(subject, grade, limit = 10) {
    const cacheKey = `leaderboard:${subject}:${grade}:${limit}`;

    try {
      // Try to get from cache
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis get error:', error);
    }

    const where = {};
    if (subject) where.subject = subject;
    if (grade) where.grade = parseInt(grade);

    const leaderboard = await prisma.leaderboardEntry.findMany({
      where,
      include: {
        user: {
          select: {
            username: true
          }
        }
      },
      orderBy: [
        { bestScore: 'desc' },
        { updatedAt: 'asc' }
      ],
      take: limit
    });

    // Add ranking
    const rankedLeaderboard = leaderboard.map((entry, index) => ({
      rank: index + 1,
      username: entry.user.username,
      subject: entry.subject,
      grade: entry.grade,
      bestScore: entry.bestScore,
      updatedAt: entry.updatedAt
    }));

    // Cache for 5 minutes
    try {
      await redisClient.setEx(cacheKey, 300, JSON.stringify(rankedLeaderboard));
    } catch (error) {
      console.error('Redis set error:', error);
    }

    return rankedLeaderboard;
  }

  async getUserRanking(userId, subject, grade) {
    const where = {};
    if (subject) where.subject = subject;
    if (grade) where.grade = parseInt(grade);

    // Get user's leaderboard entry
    const userEntry = await prisma.leaderboardEntry.findFirst({
      where: { userId, ...where },
      include: {
        user: { select: { username: true } },
      },
    });

    if (!userEntry) return null;

    //  Count users with higher scores to determine rank
    const higherScoreCount = await prisma.leaderboardEntry.count({
      where: {
        ...where,
        OR: [
          { bestScore: { gt: userEntry.bestScore } },
          { bestScore: userEntry.bestScore, updatedAt: { lt: userEntry.updatedAt } },
        ],
      },
    });

    const rank = higherScoreCount + 1;

    //  Get all submissions of the user, optionally filtered by subject/grade
    const submissions = await prisma.submission.findMany({
      where: {
        userId,
        quiz: {
          ...(subject ? { subject } : {}),
          ...(grade ? { grade: parseInt(grade) } : {}),
        },
      },
      include: {
        quiz: { select: { subject: true, grade: true, maxScore: true } },
      },
    });

    //  Compute metrics per subject & grade
    const metrics = {};
    let totalScore = 0;

    submissions.forEach((sub) => {
      const key = `${sub.quiz.subject}_Grade${sub.quiz.grade}`;
      if (!metrics[key]) {
        metrics[key] = {
          subject: sub.quiz.subject,
          grade: sub.quiz.grade,
          quizzesAttempted: 0,
          totalScore: 0,
          avgScore: 0,
          maxScore: 0,
        };
      }
      metrics[key].quizzesAttempted += 1;
      metrics[key].totalScore += sub.score ?? 0;
      metrics[key].maxScore = Math.max(metrics[key].maxScore, sub.maxScore ?? 0);
      totalScore += sub.score ?? 0;
    });

    // Compute averages
    Object.values(metrics).forEach((m) => {
      m.avgScore = m.quizzesAttempted > 0 ? m.totalScore / m.quizzesAttempted : 0;
    });

    const overallAvgScore = submissions.length > 0 ? totalScore / submissions.length : 0;

    //  Return combined result
    return {
      rank,
      username: userEntry.user.username,
      subject: userEntry.subject,
      grade: userEntry.grade,
      bestScore: userEntry.bestScore,
      updatedAt: userEntry.updatedAt,
      overview: {
        perSubjectGrade: Object.values(metrics),
        totalQuizzesAttempted: submissions.length,
        overallAvgScore,
      },
    };
  }

}



module.exports = new LeaderboardService();