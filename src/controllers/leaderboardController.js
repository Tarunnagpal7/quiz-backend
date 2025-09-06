const leaderboardService = require('../services/leaderboardService');

class LeaderboardController {
  async getLeaderboard(req, res) {
    try {
      const { subject, grade, limit } = req.query;
      const leaderboard = await leaderboardService.getLeaderboard(
        subject,
        grade,
        limit ? parseInt(limit) : 10
      );
      
      res.json({
        success: true,
        data: leaderboard
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  async getUserRanking(req, res) {
    try {
      const { subject, grade } = req.query;
      const ranking = await leaderboardService.getUserRanking(
        req.user.id,
        subject,
        grade
      );
      
      if (!ranking) {
        return res.status(404).json({
          success: false,
          message: 'No ranking found for the specified criteria'
        });
      }
      
      res.json({
        success: true,
        data: ranking
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new LeaderboardController();