# AI Quiz Backend 

A comprehensive quiz application backend built with Express.js, PostgreSQL, Prisma, and Groq AI integration. Features include user authentication, adaptive quiz generation, AI-powered evaluation, and intelligent feedback.

## 🚀 Features

### Core Features
- **User Authentication**: JWT-based authentication with bcrypt password hashing
- **AI Quiz Generation**: Generate adaptive quizzes using Groq API with Llama models
- **Adaptive Difficulty**: Real-time difficulty adjustment based on user performance history
- **AI Evaluation**: Intelligent scoring and detailed feedback using AI
- **Smart Hints**: AI-generated hints for questions without revealing answers
- **Quiz History**: Advanced filtering by grade, subject, scores, and date ranges
- **Quiz Retry**: Retry existing quizzes with attempt tracking
- **Leaderboard**: Ranking system by subject and grade
- **Caching**: Redis integration for improved performance
- **Email Service** : Added nodemailer for email service using smtp.

### Technical Features
- **Database**: PostgreSQL with Prisma ORM
- **Security**: Helmet, CORS, rate limiting, input validation
- **Documentation**: Comprehensive Swagger/Openapi documentation
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Logging**: Morgan HTTP request logging
- **Validation**: Joi schema validation for all endpoints

## 📋 Prerequisites

- Node.js 16+ 
- PostgreSQL 12+
- Redis 6+
- Groq API key (free at console.groq.com)

## Deployed 

 - https://ai-quiz-backend-latest.onrender.com/api-docs

## Postman Collection

 - https://www.postman.com/material-technologist-37281648/assignment/collection/olrmyyn/ai-quiz-backend?action=share&creator=36752196&active-environment=36752196-d6499e83-cb4d-4658-a00b-10d54feffb4b

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd ai-quiz-backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment setup**
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/ai_quiz_db"
JWT_SECRET="your-super-secret-jwt-key-here"
GROQ_API_KEY="your-groq-api-key-here"
REDIS_URL="redis://localhost:6379"
PORT=3000
```

4. **Database setup**
```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed with sample data
npm run db:seed
```

5. **Start the server**
```bash
# Development
npm run dev

# Production
npm start
```

## 🐳 Run with Docker
 set up .env from .env.example before docker run and set port according to your network connection.
```bash
docker pull tarunnnagpal/ai-quiz-backend:latest
docker run -d -p 9090:8080 --env-file .env tarunnnagpal/ai-quiz-backend:latest

```

## 📚 API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/health

## 🔐 Authentication

The API uses JWT Bearer tokens for authentication.

### Test Accounts (from seeding)
- **Teacher**: `username: teacher1, password: password123`
- **Students**: `username: student1/student2, password: password123`
- **Admin**: `username: admin, password: password123`

### Usage
1. Register or login to get a JWT token
2. Include the token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## 🛡️ Core API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### Quizzes
- `POST /api/quizzes/generate` - Generate quiz with AI
- `POST /api/quizzes/:id/retry` - Retry existing quiz

### Submissions
- `POST /api/submissions/submit` - Submit quiz with AI evaluation
- `GET /api/submissions/history` - Get quiz history with filters
- `GET /api/submissions/hint/:questionId` - Get AI hint for question

### Leaderboard
- `GET /api/leaderboard` - Get leaderboard
- `GET /api/leaderboard/ranking` - Get user's ranking

## 🤖 AI Features with Groq

### Groq AI Integration (Llama Models)
- **Adaptive Quiz Generation**: Create quizzes with difficulty adjusted to user's performance history
- **Smart Hints**: Generate contextual hints without revealing answers
- **Personalized Feedback**: Detailed feedback with improvement suggestions

### Example API Usage
```javascript
// Generate adaptive quiz
POST /api/quizzes/generate
{
  "subject": "Mathematics",
  "grade": 8,
  "numQuestions": 5
}

// Submit quiz responses
POST /api/submissions/submit
{
  "quizId": "quiz-uuid",
  "responses": [
    {
      "questionId": "question-uuid-1",
      "userResponse": "A"
    }
  ]
}

// Get quiz history with filters
GET /api/submissions/history?subject=Mathematics&grade=8&from=01/09/2024&to=09/09/2024

// Get AI hint
GET /api/submissions/hint/question-uuid
```

## 📊 Database Schema

The application uses the following main entities:

- **Users**: Authentication and user management
- **Quizzes**: Quiz metadata and configuration
- **Questions**: Individual quiz questions with AI hints
- **QuestionOptions**: Multiple choice options
- **Submissions**: Quiz attempts and scoring
- **SubmissionAnswers**: Individual answer tracking
- **LeaderboardEntries**: Ranking and best scores

## 🔧 Configuration

### Environment Variables
| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `GROQ_API_KEY` | Groq API key | Required |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |

### Rate Limiting
- Window: 15 minutes
- Max requests: 100 per IP
- Configurable via environment variables

## 🚀 Deployment

### Prerequisites for Production
1. PostgreSQL database
2. Redis instance
3. Groq API key
4. SSL certificate (recommended)

### Environment Setup
1. Set `NODE_ENV=production`
2. Configure production database URL
3. Set secure JWT secret
4. Configure CORS for your frontend domain

### Performance Optimizations
- Redis caching for frequently accessed data
- Database indexing on foreign keys
- Compression middleware
- Rate limiting
- Connection pooling via Prisma

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## 📝 Development

### Code Style
- ESLint configuration included
- Automatic formatting on save
- Consistent error handling patterns

### Database Migrations
```bash
# Create migration
npx prisma migrate dev --name migration_name

# Reset database
npx prisma migrate reset

# Deploy migrations
npx prisma migrate deploy
```




### Adding New Features
1. Create service in `/src/services/`
2. Add controller in `/src/controllers/`
3. Define routes in `/src/routes/`
4. Add validation schemas
5. Update Swagger documentation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Troubleshooting

### Common Issues

**Database Connection Issues**
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure database exists

**Redis Connection Issues**
- Verify Redis is running
- Check REDIS_URL format
- Test Redis connectivity

**Groq API Issues**
- Verify API key is correct
- Check API quotas and limits
- Ensure network connectivity

### Logs
The application provides detailed logging:
- Development: Colorized console logs
- Production: JSON structured logs
- Error tracking with stack traces
