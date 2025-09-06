const quizService = require('../services/quizService');

class QuizController {
  async generateAdaptiveQuiz(req, res) {
    try {
      const result = await quizService.generateAdaptiveQuiz(req.user.id, req.body);
      
      res.status(201).json({
        success: true,
        message: 'Adaptive quiz generated successfully with AI',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }


  async retryQuiz(req, res) {
    try {
      const result = await quizService.retryQuiz(req.params.id, req.user.id);
      
      res.json({
        success: true,
        message: 'Quiz retry initiated successfully',
        data: result
      });
    } catch (error) {
      const status = error.message === 'Quiz not found' ? 404 : 400;
      
      res.status(status).json({
        success: false,
        message: error.message
      });
    }
  }

  async getMyQuizzes(req, res) {
    try {
      const quizzes = await quizService.getQuizzesByCreator(req.user.id);
      res.json({
        success: true,
        data: { quizzes }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user quizzes'
      });
    }
  }
}

module.exports = new QuizController();