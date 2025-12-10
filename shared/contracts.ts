// contracts.ts
// Shared API contracts (schemas and types) used by both the server and the app.
// Import in the app as: `import { type GetSampleResponse } from "@shared/contracts"`
// Import in the server as: `import { postSampleRequestSchema } from "@shared/contracts"`

import { z } from "zod";

// ============================================
// Interest Areas
// ============================================
export const interestAreas = [
  "Blockchain",
  "Trading",
  "Programming",
  "Databases",
  "Machine Learning",
  "Web Development",
  "Cybersecurity",
  "Statistics",
  "General Math",
] as const;

export type InterestArea = (typeof interestAreas)[number];

// ============================================
// Occupations
// ============================================
export const occupations = [
  "Student",
  "Developer",
  "Trader",
  "Data Analyst",
  "Designer",
  "Product Manager",
  "Entrepreneur",
  "Researcher",
  "Other",
] as const;

export type Occupation = (typeof occupations)[number];

// ============================================
// Difficulty Levels
// ============================================
export const difficulties = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof difficulties)[number];

// ============================================
// User Profile
// ============================================
export const userProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  occupation: z.string(),
  learningGoal: z.string(),
  interests: z.array(z.string()),
  totalPoints: z.number(),
  totalSolved: z.number(),
  easyCorrect: z.number(),
  easyTotal: z.number(),
  mediumCorrect: z.number(),
  mediumTotal: z.number(),
  hardCorrect: z.number(),
  hardTotal: z.number(),
  currentStreak: z.number(),
  longestStreak: z.number(),
  level: z.string(),
  lastActiveDate: z.string().nullable(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

// ============================================
// Problem
// ============================================
export const problemSchema = z.object({
  id: z.string(),
  userProfileId: z.string(),
  difficulty: z.string(),
  field: z.string(),
  statement: z.string(),
  correctAnswer: z.string(),
  explanation: z.string(),
  hints: z.array(z.string()),
  formulas: z.string().nullable(),
  userAnswer: z.string().nullable(),
  isCorrect: z.boolean().nullable(),
  timeTaken: z.number().nullable(),
  pointsAwarded: z.number(),
  hintsUsed: z.number(),
  status: z.string(),
  isFavorite: z.boolean(),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});

export type Problem = z.infer<typeof problemSchema>;

// ============================================
// API: Create/Update User Profile
// ============================================
export const createProfileRequestSchema = z.object({
  occupation: z.string(),
  learningGoal: z.string(),
  interests: z.array(z.string()),
});

export type CreateProfileRequest = z.infer<typeof createProfileRequestSchema>;

export const createProfileResponseSchema = z.object({
  success: z.boolean(),
  profile: userProfileSchema.optional(),
  message: z.string().optional(),
});

export type CreateProfileResponse = z.infer<typeof createProfileResponseSchema>;

// ============================================
// API: Get User Profile
// ============================================
export const getProfileResponseSchema = z.object({
  profile: userProfileSchema.nullable(),
});

export type GetProfileResponse = z.infer<typeof getProfileResponseSchema>;

// ============================================
// API: Generate Problem
// ============================================
export const generateProblemRequestSchema = z.object({
  difficulty: z.enum(difficulties),
});

export type GenerateProblemRequest = z.infer<typeof generateProblemRequestSchema>;

export const generateProblemResponseSchema = z.object({
  success: z.boolean(),
  problem: problemSchema.optional(),
  message: z.string().optional(),
});

export type GenerateProblemResponse = z.infer<typeof generateProblemResponseSchema>;

// ============================================
// API: Submit Answer
// ============================================
export const submitAnswerRequestSchema = z.object({
  problemId: z.string(),
  userAnswer: z.string(),
  timeTaken: z.number(),
  hintsUsed: z.number(),
});

export type SubmitAnswerRequest = z.infer<typeof submitAnswerRequestSchema>;

export const submitAnswerResponseSchema = z.object({
  success: z.boolean(),
  isCorrect: z.boolean(),
  pointsAwarded: z.number(),
  explanation: z.string(),
  correctAnswer: z.string(),
  message: z.string().optional(),
});

export type SubmitAnswerResponse = z.infer<typeof submitAnswerResponseSchema>;

// ============================================
// API: Skip Problem
// ============================================
export const skipProblemRequestSchema = z.object({
  problemId: z.string(),
});

export type SkipProblemRequest = z.infer<typeof skipProblemRequestSchema>;

export const skipProblemResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

export type SkipProblemResponse = z.infer<typeof skipProblemResponseSchema>;

// ============================================
// API: Get Problem History
// ============================================
export const getHistoryRequestSchema = z.object({
  difficulty: z.string().optional(),
  field: z.string().optional(),
  status: z.string().optional(),
  limit: z.number().optional(),
  offset: z.number().optional(),
});

export type GetHistoryRequest = z.infer<typeof getHistoryRequestSchema>;

export const getHistoryResponseSchema = z.object({
  problems: z.array(problemSchema),
  total: z.number(),
});

export type GetHistoryResponse = z.infer<typeof getHistoryResponseSchema>;

// ============================================
// API: Toggle Favorite
// ============================================
export const toggleFavoriteRequestSchema = z.object({
  problemId: z.string(),
});

export type ToggleFavoriteRequest = z.infer<typeof toggleFavoriteRequestSchema>;

export const toggleFavoriteResponseSchema = z.object({
  success: z.boolean(),
  isFavorite: z.boolean(),
});

export type ToggleFavoriteResponse = z.infer<typeof toggleFavoriteResponseSchema>;

// ============================================
// API: Get Stats
// ============================================
export const getStatsResponseSchema = z.object({
  profile: userProfileSchema.nullable(),
  recentActivity: z.array(
    z.object({
      date: z.string(),
      count: z.number(),
    })
  ),
  fieldStats: z.array(
    z.object({
      field: z.string(),
      correct: z.number(),
      total: z.number(),
    })
  ),
});

export type GetStatsResponse = z.infer<typeof getStatsResponseSchema>;

// ============================================
// Legacy exports for compatibility
// ============================================
export const getSampleResponseSchema = z.object({
  message: z.string(),
});
export type GetSampleResponse = z.infer<typeof getSampleResponseSchema>;

export const postSampleRequestSchema = z.object({
  value: z.string(),
});
export type PostSampleRequest = z.infer<typeof postSampleRequestSchema>;
export const postSampleResponseSchema = z.object({
  message: z.string(),
});
export type PostSampleResponse = z.infer<typeof postSampleResponseSchema>;

export const uploadImageRequestSchema = z.object({
  image: z.instanceof(File),
});
export type UploadImageRequest = z.infer<typeof uploadImageRequestSchema>;
export const uploadImageResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  url: z.string(),
  filename: z.string(),
});
export type UploadImageResponse = z.infer<typeof uploadImageResponseSchema>;
