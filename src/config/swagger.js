const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AI Quiz Backend API',
      version: '1.0.0',
      description: 'A comprehensive quiz application backend with AI features, built with Express.js, PostgreSQL, and Gorq AI',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: process.env.NODE_ENV === 'production' 
          ? 'https://ai-quiz-backend-latest.onrender.com' 
          : `http://localhost:${process.env.PORT || 3000}`,
        description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            username: { type: 'string', example: 'john_doe' },
            email: { type: 'string', example: 'john@gmail.com' },
            password: { type: 'string', example: 'hashedpassword123' },
            created_at: { type: 'string', format: 'date-time', example: '2025-08-23T12:34:56Z' }
          }
        },
        Quiz: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            created_by: { type: 'integer', example: 1 },
            subject: { type: 'string', example: 'Mathematics' },
            grade: { type: 'integer', example: 5 },
            total_questions: { type: 'integer', example: 10 },
            max_score: { type: 'integer', example: 100 },
            difficulty: { type: 'string', example: 'MEDIUM' },
            created_at: { type: 'string', format: 'date-time' }
          }
        },
        Question: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            quiz_id: { type: 'string', format: 'uuid' },
            question_text: { type: 'string', example: 'What is 2 + 2?' },
            difficulty: { type: 'string', example: 'EASY' },
            correct_answer: { type: 'string', example: '4' },
            ai_hint: { type: 'string', example: 'Think of pairs' },
            created_at: { type: 'string', format: 'date-time' },
            adapted: { type: 'boolean', example: false }
          }
        },
        QuestionOption: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            question_id: { type: 'string', format: 'uuid' },
            option_key: { type: 'string', example: 'A' },
            option_text: { type: 'string', example: '4' }
          }
        },
        Submission: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            quiz_id: { type: 'string', format: 'uuid' },
            user_id: { type: 'integer' },
            attempt_number: { type: 'integer', example: 1 },
            score: { type: 'integer', example: 80 },
            max_score: { type: 'integer', example: 100 },
            submitted_at: { type: 'string', format: 'date-time' },
            completed_at: { type: 'string', format: 'date-time' },
            ai_feedback: { type: 'string', example: 'Review multiplication rules' }
          }
        },
        SubmissionAnswer: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            submission_id: { type: 'string', format: 'uuid' },
            question_id: { type: 'string', format: 'uuid' },
            user_response: { type: 'string', example: '4' },
            is_correct: { type: 'boolean', example: true },
          }
        },
        LeaderboardEntry: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            user_id: { type: 'integer' },
            subject: { type: 'string', example: 'Math' },
            grade: { type: 'integer', example: 5 },
            best_score: { type: 'integer', example: 95 },
            updated_at: { type: 'string', format: 'date-time' }
          }
        }
      },
      responses: {
        UnauthorizedError: {
          description: 'Access token is missing or invalid',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: false },
                  message: { type: 'string', example: 'Access token required' }
                }
              }
            }
          }
        },
        ValidationError: {
          description: 'Request validation failed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: false },
                  message: { type: 'string', example: 'Validation error' },
                  details: { type: 'string', example: 'Username is required' }
                }
              }
            }
          }
        }
      }
    },
    tags: [
      { name: 'Authentication', description: 'User authentication endpoints' },
      { name: 'Quizzes', description: 'Quiz management endpoints' },
      { name: 'Submissions', description: 'Quiz submission and AI hints endpoints' },
      { name: 'Leaderboard', description: 'Leaderboard and ranking endpoints' }
    ]
  },
  apis: ['./src/routes/*.js']
};

const specs = swaggerJsdoc(options);

module.exports = specs;
