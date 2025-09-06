const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const { authenticateToken } = require('../middleware/auth');
const { validate, validateParams, schemas } = require('../middleware/validation');

/**
 * @swagger
 * components:
 *   schemas:
 *     GenerateQuizRequest:
 *       type: object
 *       required:
 *         - subject
 *         - grade
 *         - numQuestions
 *       properties:
 *         subject:
 *           type: string
 *           example: "Mathematics"
 *         grade:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *           example: 8
 *         numQuestions:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           example: 5
 *         difficulty:
 *           type: string
 *           enum: [EASY, MEDIUM, HARD]
 *           description: "Optional - will be determined by AI based on user history if not provided"
 */

/**
 * @swagger
 * /api/quizzes/generate:
 *   post:
 *     summary: Generate a quiz using AI with adaptive difficulty
 *     tags: [Quizzes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/GenerateQuizRequest'
 *     responses:
 *       201:
 *         description: Quiz generated successfully with adaptive difficulty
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
 *                     quiz:
 *                       type: object
 *                     adaptiveInfo:
 *                       type: object
 *                       properties:
 *                         userPerformanceLevel:
 *                           type: string
 *                         difficultyDistribution:
 *                           type: object
 */
router.post('/generate', authenticateToken, validate(schemas.generateQuiz), quizController.generateAdaptiveQuiz);

/**
 * @swagger
 * /api/quizzes/{id}/retry:
 *   post:
 *     summary: Retry an existing quiz (creates new attempt)
 *     tags: [Quizzes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: Quiz id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Quiz retry initiated successfully
 */
router.post('/:id/retry', authenticateToken, validateParams(schemas.quizParams), quizController.retryQuiz);

/**
 * @swagger
 * /api/quizzes/mine:
 *   get:
 *     summary: Get quizzes created by the authenticated user
 *     tags: [Quizzes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of quizzes created by the user
 */
router.get('/mine', authenticateToken, quizController.getMyQuizzes);


module.exports = router;