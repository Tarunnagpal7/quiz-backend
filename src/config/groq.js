const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const generateAIHint = async (question, correctAnswer) => {
  try {
    const prompt = `Create a helpful hint for this quiz question without giving away the answer directly:

Question: ${question}
Correct Answer: ${correctAnswer}

Provide a subtle hint that guides the student toward the correct answer without revealing it completely.
Keep the hint educational and encouraging. Respond with just the hint text, no additional formatting.`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an educational AI assistant that provides helpful hints for quiz questions. Always provide concise, encouraging hints that guide students without revealing the answer."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.7,
      max_tokens: 150
    });

    return completion.choices[0]?.message?.content || 'Think carefully about the key concepts in this question.';
  } catch (error) {
    console.error('Error generating AI hint:', error);
    return 'Think carefully about the key concepts in this question.';
  }
};

const generateAIFeedback = async (score, maxScore, subject, grade, incorrectAnswers, detailedResults) => {
  try {
    const percentage = Math.round((score / maxScore) * 100);
    
    // Analyze performance by difficulty
    const difficultyAnalysis = detailedResults.reduce((acc, result) => {
      if (!acc[result.difficulty]) {
        acc[result.difficulty] = { correct: 0, total: 0 };
      }
      acc[result.difficulty].total++;
      if (result.isCorrect) {
        acc[result.difficulty].correct++;
      }
      return acc;
    }, {});

    const analysisText = Object.entries(difficultyAnalysis)
      .map(([diff, stats]) => `${diff}: ${stats.correct}/${stats.total} correct`)
      .join(', ');

    const prompt = `Generate encouraging and constructive feedback for a student who scored ${score} out of ${maxScore} (${percentage}%) 
on a ${subject} quiz for grade ${grade}.

Performance by difficulty: ${analysisText}

Incorrect answers: ${incorrectAnswers.map(ans => `"${ans.questionText}" (answered: ${ans.userAnswer}, correct: ${ans.correctAnswer})`).join('; ')}

Provide:
1. Positive reinforcement
2. Specific areas for improvement (if applicable)
3. Study suggestions
4. Next steps for improvement
5. Motivational closing

Keep it encouraging, specific, and age-appropriate for grade ${grade}. Respond with just the feedback text, maximum 200 words.`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an educational AI assistant that provides constructive feedback to students. Always be encouraging and provide actionable advice for improvement."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.8,
      max_tokens: 200
    });

    return completion.choices[0]?.message?.content || `Good effort! You scored ${score} out of ${maxScore}. Keep practicing to improve your understanding.`;
  } catch (error) {
    console.error('Error generating AI feedback:', error);
    return `Good effort! You scored ${score} out of ${maxScore}. Keep practicing to improve your understanding.`;
  }
};

const generateQuizQuestions = async (subject, grade, difficultyDistribution, numQuestions) => {
  try {
    let prompt;
    
    if (difficultyDistribution.difficulty === 'ADAPTIVE') {
      const { EASY, MEDIUM, HARD } = difficultyDistribution.distribution;
      prompt = `Generate ${numQuestions} multiple choice questions for:
Subject: ${subject}
Grade: ${grade}

Create questions with this difficulty distribution:
- ${EASY} EASY questions (basic concepts, straightforward)
- ${MEDIUM} MEDIUM questions (intermediate concepts, some reasoning)
- ${HARD} HARD questions (advanced concepts, complex reasoning)

For each question, provide:
1. Question text
2. Four options (A, B, C, D)
3. Correct answer (letter)
4. Difficulty level (EASY, MEDIUM, or HARD)
5. Brief explanation

Format as a valid JSON array with this exact structure:
[
  {
    "questionText": "Question here?",
    "difficulty": "EASY",
    "options": [
      {"key": "A", "text": "Option A"},
      {"key": "B", "text": "Option B"},
      {"key": "C", "text": "Option C"},
      {"key": "D", "text": "Option D"}
    ],
    "correctAnswer": "A",
    "explanation": "Brief explanation"
  }
]

Make questions age-appropriate and educationally valuable. Ensure the difficulty distribution matches exactly. Respond with ONLY the JSON array, no additional text.`;
    } else {
      const difficulty = difficultyDistribution.difficulty;
      prompt = `Generate ${numQuestions} multiple choice questions for:
Subject: ${subject}
Grade: ${grade}
Difficulty: ${difficulty}

For each question, provide:
1. Question text
2. Four options (A, B, C, D)
3. Correct answer (letter)
4. Brief explanation

Format as a valid JSON array with this exact structure:
[
  {
    "questionText": "Question here?",
    "difficulty": "${difficulty}",
    "options": [
      {"key": "A", "text": "Option A"},
      {"key": "B", "text": "Option B"},
      {"key": "C", "text": "Option C"},
      {"key": "D", "text": "Option D"}
    ],
    "correctAnswer": "A",
    "explanation": "Brief explanation"
  }
]

Make questions age-appropriate and educationally valuable. Respond with ONLY the JSON array, no additional text.`;
    }

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an educational AI assistant that creates quiz questions. Always respond with valid JSON format and ensure questions are appropriate for the specified grade level."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama3-70b-8192", // Using larger model for better question generation
      temperature: 0.9,
      max_tokens: 2000
    });

    const responseText = completion.choices[0]?.message?.content;
    
    // Try to parse JSON response
    try {
      // Clean the response to extract JSON
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(responseText);
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      console.error('Raw response:', responseText);
      return [];
    }
  } catch (error) {
    console.error('Error generating quiz questions:', error);
    return [];
  }
};

module.exports = {
  generateAIHint,
  generateAIFeedback,
  generateQuizQuestions
};