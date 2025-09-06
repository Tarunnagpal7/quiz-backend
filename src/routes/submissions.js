const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submissionController');
const { authenticateToken } = require('../middleware/auth');
const { validate, validateParams, schemas } = require('../middleware/validation');

/**
 * @swagger
 * components:
 *   schemas:
 *     QuizSubmissionRequest:
 *       type: object
 *       required:
 *         - quizId
 *         - responses
 *       properties:
 *         quizId:
 *           type: string
 *           format: uuid
 *         responses:
 *           type: array
 *           items:
 *             type: object
 *             required:
 *               - questionId
 *               - userResponse
 *             properties:
 *               questionId:
 *                 type: string
 *                 format: uuid
 *               userResponse:
 *                 type: string
 *                 example: "A"
 */

/**
 * @swagger
 * /api/submissions/submit:
 *   post:
 *     summary: Submit quiz responses with AI evaluation
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/QuizSubmissionRequest'
 *     responses:
 *       201:
 *         description: Quiz submitted and evaluated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     submission:
 *                       type: object
 *                     aiEvaluation:
 *                       type: object
 *                     score:
 *                       type: integer
 *                     aiFeedback:
 *                       type: string
 */
router.post('/submit', authenticateToken, validate(schemas.submitQuiz), submissionController.submitQuizWithAI);

/**
 * @swagger
 * /api/submissions/history:
 *   get:
 *     summary: Get quiz submission history with filters
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: grade
 *         schema:
 *           type: integer
 *       - in: query
 *         name: subject
 *         schema:
 *           type: string
 *       - in: query
 *         name: minScore
 *         schema:
 *           type: integer
 *       - in: query
 *         name: maxScore
 *         schema:
 *           type: integer
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *           example: "23/04/2024"
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *           example: "23/04/2024"
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [EASY, MEDIUM, HARD]
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: Quiz history retrieved successfully
 */
router.get('/history', authenticateToken, submissionController.getQuizHistory);

/**
 * @swagger
 * /api/submissions/hint/{questionId}:
 *   get:
 *     summary: Get AI-generated hint for a specific question
 *     tags: [Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: questionId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: AI hint generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     hint:
 *                       type: string
 *                     questionText:
 *                       type: string
 */
router.get('/hint/:questionId', authenticateToken, validateParams(schemas.questionParams), submissionController.getAIHint);

module.exports = router;