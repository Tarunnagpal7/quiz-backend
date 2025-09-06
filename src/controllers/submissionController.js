const submissionService = require('../services/submissionService');
class SubmissionController {
  async submitQuizWithAI(req, res) {
    try {
      const submissionData = {
        ...req.body,
        userId: req.user.id
      };
      
      const result = await submissionService.submitQuizWithAI(submissionData);

      
 
      
      res.status(201).json({
        success: true,
        message: 'Quiz submitted and evaluated successfully',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async getQuizHistory(req, res) {
    try {
      const history = await submissionService.getQuizHistory(req.user.id, req.query);
      
      res.json({
        success: true,
        message: 'Quiz history retrieved successfully',
        data: history
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  async getAIHint(req, res) {
    try {
      const hint = await submissionService.getAIHint(req.params.questionId);
      
      res.json({
        success: true,
        message: 'AI hint generated successfully',
        data: hint
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new SubmissionController();