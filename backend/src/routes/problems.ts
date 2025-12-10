import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db";
import { env } from "../env";
import { type AppType } from "../types";
import {
  generateProblemRequestSchema,
  type GenerateProblemResponse,
  submitAnswerRequestSchema,
  type SubmitAnswerResponse,
  skipProblemRequestSchema,
  type SkipProblemResponse,
  type GetHistoryResponse,
  toggleFavoriteRequestSchema,
  type ToggleFavoriteResponse,
  type GetStatsResponse,
  type Problem,
  type UserProfile,
} from "@/shared/contracts";

const problemsRouter = new Hono<AppType>();

// Points awarded per difficulty
const POINTS = {
  EASY: 10,
  MEDIUM: 25,
  HARD: 50,
};

// Calculate level based on total points
function calculateLevel(points: number): string {
  if (points >= 2000) return "Expert";
  if (points >= 1000) return "Advanced";
  if (points >= 500) return "Intermediate";
  return "Beginner";
}

// Helper to transform DB problem to API problem
function transformProblem(dbProblem: {
  id: string;
  userProfileId: string;
  difficulty: string;
  field: string;
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string;
  formulas: string | null;
  userAnswer: string | null;
  isCorrect: boolean | null;
  timeTaken: number | null;
  pointsAwarded: number;
  hintsUsed: number;
  status: string;
  isFavorite: boolean;
  createdAt: Date;
  completedAt: Date | null;
}): Problem {
  return {
    id: dbProblem.id,
    userProfileId: dbProblem.userProfileId,
    difficulty: dbProblem.difficulty,
    field: dbProblem.field,
    statement: dbProblem.statement,
    correctAnswer: dbProblem.correctAnswer,
    explanation: dbProblem.explanation,
    hints: JSON.parse(dbProblem.hints),
    formulas: dbProblem.formulas,
    userAnswer: dbProblem.userAnswer,
    isCorrect: dbProblem.isCorrect,
    timeTaken: dbProblem.timeTaken,
    pointsAwarded: dbProblem.pointsAwarded,
    hintsUsed: dbProblem.hintsUsed,
    status: dbProblem.status,
    isFavorite: dbProblem.isFavorite,
    createdAt: dbProblem.createdAt.toISOString(),
    completedAt: dbProblem.completedAt?.toISOString() ?? null,
  };
}

// Helper to transform DB profile to API profile
function transformProfile(dbProfile: {
  id: string;
  userId: string;
  occupation: string;
  learningGoal: string;
  interests: string;
  totalPoints: number;
  totalSolved: number;
  easyCorrect: number;
  easyTotal: number;
  mediumCorrect: number;
  mediumTotal: number;
  hardCorrect: number;
  hardTotal: number;
  currentStreak: number;
  longestStreak: number;
  level: string;
  lastActiveDate: Date | null;
}): UserProfile {
  return {
    id: dbProfile.id,
    userId: dbProfile.userId,
    occupation: dbProfile.occupation,
    learningGoal: dbProfile.learningGoal,
    interests: JSON.parse(dbProfile.interests),
    totalPoints: dbProfile.totalPoints,
    totalSolved: dbProfile.totalSolved,
    easyCorrect: dbProfile.easyCorrect,
    easyTotal: dbProfile.easyTotal,
    mediumCorrect: dbProfile.mediumCorrect,
    mediumTotal: dbProfile.mediumTotal,
    hardCorrect: dbProfile.hardCorrect,
    hardTotal: dbProfile.hardTotal,
    currentStreak: dbProfile.currentStreak,
    longestStreak: dbProfile.longestStreak,
    level: dbProfile.level,
    lastActiveDate: dbProfile.lastActiveDate?.toISOString() ?? null,
  };
}

// Generate problem using Claude API
async function generateProblemWithClaude(
  profile: { occupation: string; learningGoal: string; interests: string },
  difficulty: string
): Promise<{
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string[];
  field: string;
  formulas: string | null;
}> {
  const apiKey = env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    // Fallback to sample problems if no API key
    console.log("⚠️ No Anthropic API key found, using sample problem");
    return generateSampleProblem(profile, difficulty);
  }

  const interests = JSON.parse(profile.interests) as string[];
  const selectedField = interests[Math.floor(Math.random() * interests.length)] || "General Math";
  const timestamp = Date.now();
  const uniqueId = Math.random().toString(36).substring(7);

  const systemPrompt = `You are an expert problem generator for an educational app called ProblemForge. Generate unique, engaging problems based on the user's interests and background. Each problem should be solvable and have a clear correct answer.

IMPORTANT: Generate a DIFFERENT and UNIQUE problem each time. Use the timestamp ${timestamp} and ID ${uniqueId} to ensure uniqueness.

The user is a ${profile.occupation} who is learning: ${profile.learningGoal}
Their interests include: ${interests.join(", ")}

Generate a ${difficulty} difficulty problem in the field of: ${selectedField}

Difficulty guidelines:
- EASY: Basic concepts, straightforward calculations, 1-2 step problems
- MEDIUM: Intermediate complexity, requires multiple steps, combines concepts
- HARD: Advanced concepts, complex multi-step reasoning, real-world applications

Your response MUST be valid JSON with this exact structure:
{
  "statement": "The problem statement (clear and complete)",
  "correctAnswer": "The exact correct answer (number, text, or short phrase)",
  "explanation": "A detailed step-by-step explanation of how to solve the problem",
  "hints": ["First hint that gives a small nudge", "Second hint with more guidance", "Third hint nearly reveals the approach"],
  "formulas": "Any relevant formulas used (or null if none)"
}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: systemPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Claude API error: ${response.status} - ${errorText}`);
      return generateSampleProblem(profile, difficulty);
    }

    const data = (await response.json()) as {
      content: Array<{ type: string; text: string }>;
    };

    const textContent = data.content.find((c) => c.type === "text");
    if (!textContent) {
      console.error("❌ No text content in Claude response");
      return generateSampleProblem(profile, difficulty);
    }

    // Parse the JSON from Claude's response
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("❌ No JSON found in Claude response");
      return generateSampleProblem(profile, difficulty);
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      statement: string;
      correctAnswer: string;
      explanation: string;
      hints: string[];
      formulas: string | null;
    };

    return {
      ...parsed,
      field: selectedField,
    };
  } catch (error) {
    console.error("❌ Error generating problem with Claude:", error);
    return generateSampleProblem(profile, difficulty);
  }
}

// Sample problems as fallback
function generateSampleProblem(
  profile: { occupation: string; learningGoal: string; interests: string },
  difficulty: string
): {
  statement: string;
  correctAnswer: string;
  explanation: string;
  hints: string[];
  field: string;
  formulas: string | null;
} {
  const interests = JSON.parse(profile.interests) as string[];
  const selectedField = interests[Math.floor(Math.random() * interests.length)] || "General Math";

  const problems: Record<string, Record<string, any>> = {
    "General Math": {
      EASY: {
        statement:
          "If you have 3 boxes with 12 apples each, and you give away 10 apples, how many apples do you have left?",
        correctAnswer: "26",
        explanation:
          "Total apples = 3 x 12 = 36. After giving away 10: 36 - 10 = 26 apples.",
        hints: ["First calculate the total", "Multiply boxes by apples per box", "Then subtract"],
        formulas: "Total = boxes x apples_per_box - given_away",
      },
      MEDIUM: {
        statement:
          "A rectangle has a perimeter of 40 cm and length that is 3 times its width. What is the area?",
        correctAnswer: "75",
        explanation:
          "Let width = w, length = 3w. Perimeter: 2(w + 3w) = 40, so 8w = 40, w = 5. Length = 15. Area = 5 x 15 = 75 sq cm.",
        hints: [
          "Set up equations using perimeter formula",
          "Express length in terms of width",
          "Solve for width first",
        ],
        formulas: "Perimeter = 2(l + w), Area = l x w",
      },
      HARD: {
        statement:
          "Find the sum of all prime numbers between 50 and 100.",
        correctAnswer: "732",
        explanation:
          "Primes between 50-100: 53, 59, 61, 67, 71, 73, 79, 83, 89, 97. Sum = 732.",
        hints: [
          "List all primes in the range",
          "Check divisibility for each number",
          "A prime has exactly 2 factors",
        ],
        formulas: null,
      },
    },
    Statistics: {
      EASY: {
        statement:
          "Find the mean of these numbers: 12, 15, 18, 21, 24",
        correctAnswer: "18",
        explanation:
          "Mean = (12 + 15 + 18 + 21 + 24) / 5 = 90 / 5 = 18",
        hints: ["Add all numbers", "Count how many numbers", "Divide sum by count"],
        formulas: "Mean = Sum of values / Number of values",
      },
      MEDIUM: {
        statement:
          "In a dataset with values 10, 20, 30, 40, 50, what is the standard deviation?",
        correctAnswer: "14.14",
        explanation:
          "Mean = 30. Variance = [(10-30)² + (20-30)² + (30-30)² + (40-30)² + (50-30)²] / 5 = 200. SD = √200 ≈ 14.14",
        hints: ["First find the mean", "Calculate squared differences from mean", "Take square root of variance"],
        formulas: "SD = √(Σ(x-μ)²/n)",
      },
      HARD: {
        statement:
          "If events A and B are independent with P(A)=0.6 and P(B)=0.4, what is P(A∪B)?",
        correctAnswer: "0.76",
        explanation:
          "For independent events: P(A∪B) = P(A) + P(B) - P(A∩B) = P(A) + P(B) - P(A)P(B) = 0.6 + 0.4 - 0.24 = 0.76",
        hints: ["Use the union formula", "For independent events, P(A∩B) = P(A) x P(B)", "Substitute and calculate"],
        formulas: "P(A∪B) = P(A) + P(B) - P(A∩B)",
      },
    },
    Programming: {
      EASY: {
        statement:
          "What is the time complexity of accessing an element in an array by index?",
        correctAnswer: "O(1)",
        explanation:
          "Array access by index is O(1) constant time because arrays store elements in contiguous memory locations, allowing direct address calculation.",
        hints: ["Think about how arrays store data", "Is iteration needed?", "Direct memory access"],
        formulas: null,
      },
      MEDIUM: {
        statement:
          "How many comparisons does binary search make in the worst case for an array of 1024 elements?",
        correctAnswer: "10",
        explanation:
          "Binary search has O(log n) complexity. log₂(1024) = 10, so maximum 10 comparisons are needed.",
        hints: ["Binary search halves the search space each time", "What power of 2 equals 1024?", "log₂(1024) = ?"],
        formulas: "Comparisons = log₂(n)",
      },
      HARD: {
        statement:
          "What is the time complexity of building a heap from n elements using the bottom-up approach?",
        correctAnswer: "O(n)",
        explanation:
          "While intuition suggests O(n log n), bottom-up heap construction is actually O(n) because most nodes are near the leaves and require fewer swaps.",
        hints: ["Consider where most nodes are in a complete binary tree", "Leaf nodes need no heapify", "Sum the work at each level"],
        formulas: null,
      },
    },
    Trading: {
      EASY: {
        statement:
          "If you buy a stock at $50 and sell at $60, what is your percentage return?",
        correctAnswer: "20%",
        explanation:
          "Return = (Sell - Buy) / Buy x 100 = (60 - 50) / 50 x 100 = 20%",
        hints: ["Calculate the profit", "Divide by original investment", "Convert to percentage"],
        formulas: "Return % = (Sell - Buy) / Buy x 100",
      },
      MEDIUM: {
        statement:
          "A stock has a beta of 1.5. If the market returns 10%, what is the expected stock return (assuming risk-free rate of 2%)?",
        correctAnswer: "14%",
        explanation:
          "Using CAPM: Expected Return = Rf + β(Rm - Rf) = 2% + 1.5(10% - 2%) = 2% + 12% = 14%",
        hints: ["Use the CAPM formula", "Calculate the market risk premium first", "Multiply by beta"],
        formulas: "E(R) = Rf + β(Rm - Rf)",
      },
      HARD: {
        statement:
          "Using Black-Scholes, if a call option has delta of 0.6 and gamma of 0.05, estimate the new delta if stock price increases by $2.",
        correctAnswer: "0.7",
        explanation:
          "Delta changes by gamma x price change = 0.05 x 2 = 0.1. New delta = 0.6 + 0.1 = 0.7",
        hints: ["Gamma measures the rate of change of delta", "Delta change = Gamma x Stock price change", "Add to original delta"],
        formulas: "ΔDelta = Gamma x ΔStock Price",
      },
    },
    Blockchain: {
      EASY: {
        statement:
          "How many confirmations are typically recommended for Bitcoin transactions to be considered secure?",
        correctAnswer: "6",
        explanation:
          "6 confirmations is the standard for Bitcoin, as it makes reversing a transaction computationally impractical due to the proof-of-work required.",
        hints: ["Think about block time and security", "It's a commonly cited number", "Related to probability of reversal"],
        formulas: null,
      },
      MEDIUM: {
        statement:
          "If a blockchain network has a hash rate of 100 TH/s and difficulty requires finding a hash below 2^240, approximately how many hashes are needed on average?",
        correctAnswer: "2^16",
        explanation:
          "Target space = 2^240 out of 2^256. Probability = 2^240/2^256 = 2^(-16). Expected hashes = 2^16.",
        hints: ["Calculate the probability of finding a valid hash", "Use the ratio of target to total hash space", "Invert the probability"],
        formulas: "Expected hashes = Total hash space / Target space",
      },
      HARD: {
        statement:
          "In a PoS system with 1000 validators each staking 32 ETH, what's the probability a specific validator is selected to propose the next block?",
        correctAnswer: "0.001",
        explanation:
          "With equal stakes, each validator has equal probability: 1/1000 = 0.001 or 0.1%",
        hints: ["Consider total stake", "Each validator's stake relative to total", "Simple probability calculation"],
        formulas: "P(selected) = Validator stake / Total stake",
      },
    },
  };

  const fieldProblems = problems[selectedField] || problems["General Math"];
  const difficultyProblem = fieldProblems[difficulty] || fieldProblems["EASY"];

  return {
    ...difficultyProblem,
    field: selectedField,
  };
}

// ============================================
// POST /api/problems/generate - Generate a new problem
// ============================================
problemsRouter.post(
  "/generate",
  zValidator("json", generateProblemRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      console.log("❌ [Problems] Unauthorized access attempt");
      return c.json(
        { success: false, message: "Unauthorized" } satisfies GenerateProblemResponse,
        401
      );
    }

    const profile = await db.userProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      console.log("❌ [Problems] No profile found for user");
      return c.json(
        { success: false, message: "Please complete onboarding first" } satisfies GenerateProblemResponse,
        400
      );
    }

    const { difficulty } = c.req.valid("json");
    console.log(`📝 [Problems] Generating ${difficulty} problem for user: ${user.id}`);

    // Generate problem
    const problemData = await generateProblemWithClaude(profile, difficulty);

    // Save to database
    const problem = await db.problem.create({
      data: {
        userProfileId: profile.id,
        difficulty,
        field: problemData.field,
        statement: problemData.statement,
        correctAnswer: problemData.correctAnswer,
        explanation: problemData.explanation,
        hints: JSON.stringify(problemData.hints),
        formulas: problemData.formulas,
        status: "pending",
      },
    });

    console.log(`✅ [Problems] Problem created: ${problem.id}`);

    return c.json({
      success: true,
      problem: transformProblem(problem),
    } satisfies GenerateProblemResponse);
  }
);

// ============================================
// POST /api/problems/submit - Submit answer
// ============================================
problemsRouter.post(
  "/submit",
  zValidator("json", submitAnswerRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json(
        {
          success: false,
          isCorrect: false,
          pointsAwarded: 0,
          explanation: "",
          correctAnswer: "",
          message: "Unauthorized",
        } satisfies SubmitAnswerResponse,
        401
      );
    }

    const { problemId, userAnswer, timeTaken, hintsUsed } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json(
        {
          success: false,
          isCorrect: false,
          pointsAwarded: 0,
          explanation: "",
          correctAnswer: "",
          message: "Problem not found",
        } satisfies SubmitAnswerResponse,
        404
      );
    }

    // Check answer (case-insensitive, trim whitespace)
    const isCorrect =
      userAnswer.trim().toLowerCase() === problem.correctAnswer.trim().toLowerCase();

    // Calculate points (reduce points for hints used)
    const basePoints = POINTS[problem.difficulty as keyof typeof POINTS] || 10;
    const hintPenalty = Math.min(hintsUsed * 0.2, 0.6); // Max 60% penalty
    const pointsAwarded = isCorrect ? Math.round(basePoints * (1 - hintPenalty)) : 0;

    // Update problem
    await db.problem.update({
      where: { id: problemId },
      data: {
        userAnswer,
        isCorrect,
        timeTaken,
        hintsUsed,
        pointsAwarded,
        status: "completed",
        completedAt: new Date(),
      },
    });

    // Update user stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastActive = problem.userProfile.lastActiveDate;
    const wasActiveYesterday =
      lastActive &&
      new Date(lastActive).toDateString() ===
        new Date(Date.now() - 86400000).toDateString();
    const isNewDay =
      !lastActive || new Date(lastActive).toDateString() !== today.toDateString();

    let newStreak = problem.userProfile.currentStreak;
    if (isNewDay) {
      newStreak = wasActiveYesterday ? newStreak + 1 : 1;
    }

    const updateData: Record<string, number | string | Date> = {
      totalPoints: problem.userProfile.totalPoints + pointsAwarded,
      lastActiveDate: new Date(),
      currentStreak: newStreak,
      longestStreak: Math.max(newStreak, problem.userProfile.longestStreak),
    };

    if (isCorrect) {
      updateData.totalSolved = problem.userProfile.totalSolved + 1;
    }

    // Update difficulty-specific stats
    if (problem.difficulty === "EASY") {
      updateData.easyTotal = problem.userProfile.easyTotal + 1;
      if (isCorrect) updateData.easyCorrect = problem.userProfile.easyCorrect + 1;
    } else if (problem.difficulty === "MEDIUM") {
      updateData.mediumTotal = problem.userProfile.mediumTotal + 1;
      if (isCorrect) updateData.mediumCorrect = problem.userProfile.mediumCorrect + 1;
    } else if (problem.difficulty === "HARD") {
      updateData.hardTotal = problem.userProfile.hardTotal + 1;
      if (isCorrect) updateData.hardCorrect = problem.userProfile.hardCorrect + 1;
    }

    // Update level
    updateData.level = calculateLevel(problem.userProfile.totalPoints + pointsAwarded);

    await db.userProfile.update({
      where: { id: problem.userProfile.id },
      data: updateData,
    });

    console.log(
      `✅ [Problems] Answer submitted for ${problemId}: ${isCorrect ? "Correct" : "Incorrect"}`
    );

    return c.json({
      success: true,
      isCorrect,
      pointsAwarded,
      explanation: problem.explanation,
      correctAnswer: problem.correctAnswer,
    } satisfies SubmitAnswerResponse);
  }
);

// ============================================
// POST /api/problems/skip - Skip a problem
// ============================================
problemsRouter.post(
  "/skip",
  zValidator("json", skipProblemRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json({ success: false, message: "Unauthorized" } satisfies SkipProblemResponse, 401);
    }

    const { problemId } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json({ success: false, message: "Problem not found" } satisfies SkipProblemResponse, 404);
    }

    await db.problem.update({
      where: { id: problemId },
      data: { status: "skipped" },
    });

    console.log(`⏭️ [Problems] Problem skipped: ${problemId}`);

    return c.json({ success: true } satisfies SkipProblemResponse);
  }
);

// ============================================
// GET /api/problems/history - Get problem history
// ============================================
problemsRouter.get("/history", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({ problems: [], total: 0 } satisfies GetHistoryResponse);
  }

  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return c.json({ problems: [], total: 0 } satisfies GetHistoryResponse);
  }

  const difficulty = c.req.query("difficulty");
  const field = c.req.query("field");
  const status = c.req.query("status");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");

  const where: Record<string, any> = { userProfileId: profile.id };
  if (difficulty) where.difficulty = difficulty;
  if (field) where.field = field;
  if (status) where.status = status;

  const [problems, total] = await Promise.all([
    db.problem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    db.problem.count({ where }),
  ]);

  return c.json({
    problems: problems.map(transformProblem),
    total,
  } satisfies GetHistoryResponse);
});

// ============================================
// POST /api/problems/favorite - Toggle favorite
// ============================================
problemsRouter.post(
  "/favorite",
  zValidator("json", toggleFavoriteRequestSchema),
  async (c) => {
    const user = c.get("user");

    if (!user) {
      return c.json(
        { success: false, isFavorite: false } satisfies ToggleFavoriteResponse,
        401
      );
    }

    const { problemId } = c.req.valid("json");

    const problem = await db.problem.findUnique({
      where: { id: problemId },
      include: { userProfile: true },
    });

    if (!problem || problem.userProfile.userId !== user.id) {
      return c.json(
        { success: false, isFavorite: false } satisfies ToggleFavoriteResponse,
        404
      );
    }

    const updated = await db.problem.update({
      where: { id: problemId },
      data: { isFavorite: !problem.isFavorite },
    });

    return c.json({
      success: true,
      isFavorite: updated.isFavorite,
    } satisfies ToggleFavoriteResponse);
  }
);

// ============================================
// GET /api/problems/stats - Get user stats
// ============================================
problemsRouter.get("/stats", async (c) => {
  const user = c.get("user");

  if (!user) {
    return c.json({
      profile: null,
      recentActivity: [],
      fieldStats: [],
    } satisfies GetStatsResponse);
  }

  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    return c.json({
      profile: null,
      recentActivity: [],
      fieldStats: [],
    } satisfies GetStatsResponse);
  }

  // Get recent activity (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentProblems = await db.problem.findMany({
    where: {
      userProfileId: profile.id,
      completedAt: { gte: sevenDaysAgo },
    },
    select: { completedAt: true },
  });

  // Group by date
  const activityMap: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    activityMap[date.toISOString().split("T")[0]] = 0;
  }

  recentProblems.forEach((p) => {
    if (p.completedAt) {
      const dateKey = p.completedAt.toISOString().split("T")[0];
      if (activityMap[dateKey] !== undefined) {
        activityMap[dateKey]++;
      }
    }
  });

  const recentActivity = Object.entries(activityMap)
    .map(([date, count]) => ({ date, count }))
    .reverse();

  // Get field stats
  const allProblems = await db.problem.findMany({
    where: {
      userProfileId: profile.id,
      status: "completed",
    },
    select: { field: true, isCorrect: true },
  });

  const fieldMap: Record<string, { correct: number; total: number }> = {};
  allProblems.forEach((p) => {
    if (!fieldMap[p.field]) {
      fieldMap[p.field] = { correct: 0, total: 0 };
    }
    fieldMap[p.field].total++;
    if (p.isCorrect) fieldMap[p.field].correct++;
  });

  const fieldStats = Object.entries(fieldMap).map(([field, stats]) => ({
    field,
    ...stats,
  }));

  return c.json({
    profile: transformProfile(profile),
    recentActivity,
    fieldStats,
  } satisfies GetStatsResponse);
});

export { problemsRouter };
