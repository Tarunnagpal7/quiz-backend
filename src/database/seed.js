const bcrypt = require('bcryptjs');
const prisma = require('../config/database');

async function seed() {
  try {
    console.log('🌱 Starting database seed...');

    // Create test users
    const hashedPassword = await bcrypt.hash('password123', 12);

    const users = await prisma.user.createMany({
      data: [
        { username: 'teacher1', password: hashedPassword, email: "teacher1@example.com" },
        { username: 'student1', password: hashedPassword, email: "student1@example.com" },
        { username: 'student2', password: hashedPassword, email: "student2@example.com" },
        { username: 'admin', password: hashedPassword, email: "admin@example.com" }
      ],
      skipDuplicates: true
    });

    console.log('👥 Created test users');

    // Get created users
    const teacher = await prisma.user.findUnique({ where: { username: 'teacher1' } });
    const student1 = await prisma.user.findUnique({ where: { username: 'student1' } });
    const student2 = await prisma.user.findUnique({ where: { username: 'student2' } });

    if (!teacher || !student1 || !student2) {
      throw new Error('Failed to create users');
    }

    // Create sample quiz
    const quiz = await prisma.quiz.create({
      data: {
        createdBy: teacher.id,
        subject: 'Mathematics',
        grade: 8,
        difficulty: 'MEDIUM',
        totalQuestions: 3,
        maxScore: 3
      }
    });

    console.log('📝 Created sample quiz');

    // Create sample questions
    const questions = await prisma.question.createMany({
      data: [
        {
          quizId: quiz.id,
          questionText: 'What is 2 + 2?',
          difficulty: 'EASY',
          correctAnswer: 'A',
          aiHint: 'Think about basic addition. Start with 2 and add 2 more.'
        },
        {
          quizId: quiz.id,
          questionText: 'What is the square root of 16?',
          difficulty: 'MEDIUM',
          correctAnswer: 'B',
          aiHint: 'Consider what number multiplied by itself equals 16.'
        },
        {
          quizId: quiz.id,
          questionText: 'What is 15% of 200?',
          difficulty: 'MEDIUM',
          correctAnswer: 'C',
          aiHint: 'Convert the percentage to a decimal and multiply by 200.'
        }
      ]
    });

    console.log('❓ Created sample questions');

    // Get question IDs
    const quizQuestions = await prisma.question.findMany({
      where: { quizId: quiz.id },
      orderBy: { createdAt: 'asc' }
    });

    // Create question options
    await prisma.questionOption.createMany({
      data: [
        // Question 1 options
        { questionId: quizQuestions[0].id, optionKey: 'A', optionText: '4' },
        { questionId: quizQuestions[0].id, optionKey: 'B', optionText: '5' },
        { questionId: quizQuestions[0].id, optionKey: 'C', optionText: '3' },
        { questionId: quizQuestions[0].id, optionKey: 'D', optionText: '6' },

        // Question 2 options
        { questionId: quizQuestions[1].id, optionKey: 'A', optionText: '8' },
        { questionId: quizQuestions[1].id, optionKey: 'B', optionText: '4' },
        { questionId: quizQuestions[1].id, optionKey: 'C', optionText: '6' },
        { questionId: quizQuestions[1].id, optionKey: 'D', optionText: '2' },

        // Question 3 options
        { questionId: quizQuestions[2].id, optionKey: 'A', optionText: '20' },
        { questionId: quizQuestions[2].id, optionKey: 'B', optionText: '25' },
        { questionId: quizQuestions[2].id, optionKey: 'C', optionText: '30' },
        { questionId: quizQuestions[2].id, optionKey: 'D', optionText: '35' }
      ]
    });

    console.log('🔤 Created question options');

    // Create sample submissions
    const submission1 = await prisma.submission.create({
      data: {
        quizId: quiz.id,
        userId: student1.id,
        attemptNumber: 1,
        score: 2,
        maxScore: 3,
        completedAt: new Date(),
        aiFeedback: 'Good effort! You got 2 out of 3 questions correct. Consider reviewing percentage calculations for better understanding.'
      }
    });

    const submission2 = await prisma.submission.create({
      data: {
        quizId: quiz.id,
        userId: student2.id,
        attemptNumber: 1,
        score: 3,
        maxScore: 3,
        completedAt: new Date(),
        aiFeedback: 'Excellent work! You answered all questions correctly. Keep up the great work!'
      }
    });

    console.log('📊 Created sample submissions');

    // Create submission answers
    await prisma.submissionAnswer.createMany({
      data: [
        // Student 1 answers
        { submissionId: submission1.id, questionId: quizQuestions[0].id, userResponse: 'A', isCorrect: true },
        { submissionId: submission1.id, questionId: quizQuestions[1].id, userResponse: 'B', isCorrect: true },
        { submissionId: submission1.id, questionId: quizQuestions[2].id, userResponse: 'A', isCorrect: false },

        // Student 2 answers
        { submissionId: submission2.id, questionId: quizQuestions[0].id, userResponse: 'A', isCorrect: true },
        { submissionId: submission2.id, questionId: quizQuestions[1].id, userResponse: 'B', isCorrect: true },
        { submissionId: submission2.id, questionId: quizQuestions[2].id, userResponse: 'C', isCorrect: true }
      ]
    });

    console.log('✅ Created submission answers');

    // Create leaderboard entries
    await prisma.leaderboardEntry.createMany({
      data: [
        { userId: student2.id, subject: 'Mathematics', grade: 8, bestScore: 3 },
        { userId: student1.id, subject: 'Mathematics', grade: 8, bestScore: 2 }
      ]
    });

    console.log('🏆 Created leaderboard entries');

    console.log('✨ Database seeded successfully!');
    console.log('\n📝 Test Accounts:');
    console.log('Teacher: username=teacher1, password=password123');
    console.log('Student 1: username=student1, password=password123');
    console.log('Student 2: username=student2, password=password123');
    console.log('Admin: username=admin, password=password123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  seed();
}

module.exports = seed;