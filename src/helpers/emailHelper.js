
const nodemailer = require('nodemailer')

class EmailHelper {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  // 🔹 Template 1: Successfully Registered
  createRegistrationEmailHTML(username) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Registration Successful</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4CAF50; color: white; padding: 15px; text-align: center; }
          .content { padding: 20px; }
          .highlight { font-weight: bold; color: #4CAF50; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #888; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to AI Quiz!</h1>
          </div>
          <div class="content">
            <p>Hello <span class="highlight">${username}</span>,</p>
            <p>You have successfully registered to <b>AI Quiz</b> 🎓.</p>
            <p>Start exploring quizzes, test your knowledge, and have fun learning 🚀.</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 AI Quiz. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // 🔹 Template 2: Quiz Submission Marks
  createQuizResultEmailHTML(username, subject, score, maxScore) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Quiz Results</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #2196F3; color: white; padding: 15px; text-align: center; }
          .content { padding: 20px; }
          .score { font-size: 22px; font-weight: bold; color: #2196F3; text-align: center; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #888; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📊 AI Quiz Results</h1>
          </div>
          <div class="content">
            <p>Hello ${username},</p>
            <p>You recently completed the <b>${subject}</b> quiz.</p>
            <div class="score">Your Score: ${score} / ${maxScore}</div>
            <p>Great job! Keep practicing to improve further 🎯.</p>
          </div>
          <div class="footer">
            <p>&copy; 2025 AI Quiz. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // 🔹 Generic send function
  async sendEmail(to, subject, html) {
    try {
      await this.transporter.sendMail({
        from: `AI Quiz <${process.env.SMTP_USER}>`,
        to,
        subject,
        html,
      });

      return { success: true, message: "Email sent successfully" };
    } catch (error) {
      console.error("Email Error:", error);
      return { success: false, message: "Failed to send email" };
    }
  }

  // 🔹 Send Registration Success Email
  async sendRegistrationEmail(email, username) {
    const html = this.createRegistrationEmailHTML(username);
    return this.sendEmail(email, "🎉 Welcome to AI Quiz!", html);
  }

  // 🔹 Send Quiz Result Email
  async sendQuizResultEmail(email, username, subject, score, maxScore) {
    const html = this.createQuizResultEmailHTML(username, subject, score, maxScore);
    console.log("sending")
    return this.sendEmail(email, `📊 Your ${subject} Quiz Results`, html);
  }
}


module.exports = {
  EmailHelper
};