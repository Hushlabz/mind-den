import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db";
import { type AppType } from "../types";
import {
  createProfileRequestSchema,
  type CreateProfileResponse,
  type GetProfileResponse,
  type UserProfile,
} from "@/shared/contracts";

const profileRouter = new Hono<AppType>();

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

// ============================================
// GET /api/profile - Get user profile
// ============================================
profileRouter.get("/", async (c) => {
  const user = c.get("user");

  if (!user) {
    console.log("❌ [Profile] Unauthorized access attempt");
    return c.json({ profile: null } satisfies GetProfileResponse);
  }

  console.log(`📝 [Profile] Fetching profile for user: ${user.id}`);

  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  if (!profile) {
    console.log(`📝 [Profile] No profile found for user: ${user.id}`);
    return c.json({ profile: null } satisfies GetProfileResponse);
  }

  return c.json({
    profile: transformProfile(profile),
  } satisfies GetProfileResponse);
});

// ============================================
// POST /api/profile - Create or update profile
// ============================================
profileRouter.post("/", zValidator("json", createProfileRequestSchema), async (c) => {
  const user = c.get("user");

  if (!user) {
    console.log("❌ [Profile] Unauthorized access attempt");
    return c.json(
      { success: false, message: "Unauthorized" } satisfies CreateProfileResponse,
      401
    );
  }

  const { occupation, learningGoal, interests } = c.req.valid("json");
  console.log(`📝 [Profile] Creating/updating profile for user: ${user.id}`);

  const profile = await db.userProfile.upsert({
    where: { userId: user.id },
    update: {
      occupation,
      learningGoal,
      interests: JSON.stringify(interests),
    },
    create: {
      userId: user.id,
      occupation,
      learningGoal,
      interests: JSON.stringify(interests),
    },
  });

  console.log(`✅ [Profile] Profile saved for user: ${user.id}`);

  return c.json({
    success: true,
    profile: transformProfile(profile),
  } satisfies CreateProfileResponse);
});

export { profileRouter };
