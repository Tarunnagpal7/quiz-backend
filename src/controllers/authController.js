const authService = require('../services/authService');
const  { EmailHelper } = require( "../helpers/emailHelper");
class AuthController {
  async register(req, res) {
    try {
      const { username, password, email } = req.body;
      const result = await authService.register(username, password, email);

      const emailHelper = new EmailHelper();
 
       // Send registration email
      await emailHelper.sendRegistrationEmail(email, username);

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async login(req, res) {
    try {
      const { username, password } = req.body;
      const result = await authService.login(username, password);
      
      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message
      });
    }
  }

  async getProfile(req, res) {
    try {
      const profile = await authService.getUserProfile(req.user.id);
      
      res.json({
        success: true,
        data: profile
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new AuthController();