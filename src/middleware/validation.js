const Joi = require('joi');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: error.details[0].message
      });
    }
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.params);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parameters',
        details: error.details[0].message
      });
    }
    next();
  };
};

// Validation schemas
const schemas = {
    register: Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email({ tlds: { allow: false } }).required(),
    role: Joi.string().required(),
    password: Joi.string().min(6).required()
  }),

  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required()
  }),

  createQuiz: Joi.object({
    subject: Joi.string().min(1).max(100).required(),
    grade: Joi.number().integer().min(1).max(12).required(),
    difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').required(),
    questions: Joi.array().items(
      Joi.object({
        questionText: Joi.string().required(),
        difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').required(),
        correctAnswer: Joi.string().required(),
        options: Joi.array().items(
          Joi.object({
            key: Joi.string().required(),
            text: Joi.string().required()
          })
        ).min(2)
      })
    ).min(1)
  }),

  submitQuiz: Joi.object({
    answers: Joi.array().items(
      Joi.object({
        questionId: Joi.string().uuid().required(),
        userResponse: Joi.string().required()
      })
    ).min(1).required()
  }),

  quizParams: Joi.object({
    id: Joi.string().uuid().required()
  }),

  generateQuiz: Joi.object({
    subject: Joi.string().min(1).max(100).required(),
    grade: Joi.number().integer().min(1).max(12).required(),
    difficulty: Joi.string().valid('EASY', 'MEDIUM', 'HARD').optional().allow(null, ''),
    numQuestions: Joi.number().integer().min(1).max(20).required()
  }),

  submitQuiz: Joi.object({
    quizId: Joi.string().uuid().required(),
    responses: Joi.array().items(
      Joi.object({
        questionId: Joi.string().uuid().required(),
        userResponse: Joi.string().required()
      })
    ).min(1).required()
  }),

  questionParams: Joi.object({
    questionId: Joi.string().uuid().required()
  })
};

module.exports = {
  validate,
  validateParams,
  schemas
};