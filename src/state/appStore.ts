import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "@/lib/api";
import type {
  UserProfile,
  Problem,
  Difficulty,
  CreateProfileRequest,
  CreateProfileResponse,
  GetProfileResponse,
  GenerateProblemResponse,
  SubmitAnswerResponse,
  GetHistoryResponse,
  GetStatsResponse,
} from "@/shared/contracts";

interface AppState {
  // Auth state
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;

  // User profile
  profile: UserProfile | null;
  isLoadingProfile: boolean;

  // Current problem
  currentProblem: Problem | null;
  isGeneratingProblem: boolean;

  // Problem history
  problemHistory: Problem[];
  historyTotal: number;
  isLoadingHistory: boolean;

  // Stats
  recentActivity: Array<{ date: string; count: number }>;
  fieldStats: Array<{ field: string; correct: number; total: number }>;
  isLoadingStats: boolean;

  // Actions
  setAuthenticated: (value: boolean) => void;
  setCompletedOnboarding: (value: boolean) => void;

  // Profile actions
  fetchProfile: () => Promise<void>;
  createProfile: (data: CreateProfileRequest) => Promise<boolean>;
  updateProfile: (data: CreateProfileRequest) => Promise<boolean>;

  // Problem actions
  generateProblem: (difficulty: Difficulty) => Promise<boolean>;
  submitAnswer: (
    userAnswer: string,
    timeTaken: number,
    hintsUsed: number
  ) => Promise<SubmitAnswerResponse | null>;
  skipProblem: () => Promise<boolean>;
  clearCurrentProblem: () => void;
  toggleFavorite: (problemId: string) => Promise<boolean>;

  // History actions
  fetchHistory: (filters?: {
    difficulty?: string;
    field?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) => Promise<void>;

  // Stats actions
  fetchStats: () => Promise<void>;

  // Reset
  reset: () => void;
}

const initialState = {
  isAuthenticated: false,
  hasCompletedOnboarding: false,
  profile: null,
  isLoadingProfile: false,
  currentProblem: null,
  isGeneratingProblem: false,
  problemHistory: [],
  historyTotal: 0,
  isLoadingHistory: false,
  recentActivity: [],
  fieldStats: [],
  isLoadingStats: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setAuthenticated: (value) => set({ isAuthenticated: value }),
      setCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),

      fetchProfile: async () => {
        set({ isLoadingProfile: true });
        try {
          const response = await api.get<GetProfileResponse>("/api/profile");
          if (response.profile) {
            set({
              profile: response.profile,
              hasCompletedOnboarding: true,
              isLoadingProfile: false,
            });
          } else {
            set({ profile: null, isLoadingProfile: false });
          }
        } catch (error) {
          console.log("Failed to fetch profile:", error);
          set({ isLoadingProfile: false });
        }
      },

      createProfile: async (data) => {
        try {
          const response = await api.post<CreateProfileResponse>("/api/profile", data);
          if (response.success && response.profile) {
            set({
              profile: response.profile,
              hasCompletedOnboarding: true,
            });
            return true;
          }
          return false;
        } catch (error) {
          console.log("Failed to create profile:", error);
          return false;
        }
      },

      updateProfile: async (data) => {
        try {
          const response = await api.post<CreateProfileResponse>("/api/profile", data);
          if (response.success && response.profile) {
            set({ profile: response.profile });
            return true;
          }
          return false;
        } catch (error) {
          console.log("Failed to update profile:", error);
          return false;
        }
      },

      generateProblem: async (difficulty) => {
        set({ isGeneratingProblem: true, currentProblem: null });
        try {
          const response = await api.post<GenerateProblemResponse>("/api/problems/generate", {
            difficulty,
          });
          if (response.success && response.problem) {
            set({ currentProblem: response.problem, isGeneratingProblem: false });
            return true;
          }
          set({ isGeneratingProblem: false });
          return false;
        } catch (error) {
          console.log("Failed to generate problem:", error);
          set({ isGeneratingProblem: false });
          return false;
        }
      },

      submitAnswer: async (userAnswer, timeTaken, hintsUsed) => {
        const { currentProblem } = get();
        if (!currentProblem) return null;

        try {
          const response = await api.post<SubmitAnswerResponse>("/api/problems/submit", {
            problemId: currentProblem.id,
            userAnswer,
            timeTaken,
            hintsUsed,
          });

          // Update profile with new stats
          get().fetchProfile();

          return response;
        } catch (error) {
          console.log("Failed to submit answer:", error);
          return null;
        }
      },

      skipProblem: async () => {
        const { currentProblem } = get();
        if (!currentProblem) return false;

        try {
          await api.post("/api/problems/skip", { problemId: currentProblem.id });
          set({ currentProblem: null });
          return true;
        } catch (error) {
          console.log("Failed to skip problem:", error);
          return false;
        }
      },

      clearCurrentProblem: () => {
        set({ currentProblem: null });
      },

      toggleFavorite: async (problemId) => {
        try {
          const response = await api.post<{ success: boolean; isFavorite: boolean }>(
            "/api/problems/favorite",
            { problemId }
          );

          // Update in history if present
          const { problemHistory, currentProblem } = get();
          const updatedHistory = problemHistory.map((p) =>
            p.id === problemId ? { ...p, isFavorite: response.isFavorite } : p
          );
          set({ problemHistory: updatedHistory });

          // Update current problem if it's the same
          if (currentProblem?.id === problemId) {
            set({ currentProblem: { ...currentProblem, isFavorite: response.isFavorite } });
          }

          return response.success;
        } catch (error) {
          console.log("Failed to toggle favorite:", error);
          return false;
        }
      },

      fetchHistory: async (filters = {}) => {
        set({ isLoadingHistory: true });
        try {
          const queryParams = new URLSearchParams();
          if (filters.difficulty) queryParams.set("difficulty", filters.difficulty);
          if (filters.field) queryParams.set("field", filters.field);
          if (filters.status) queryParams.set("status", filters.status);
          if (filters.limit) queryParams.set("limit", filters.limit.toString());
          if (filters.offset) queryParams.set("offset", filters.offset.toString());

          const url = `/api/problems/history${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
          const response = await api.get<GetHistoryResponse>(url);

          set({
            problemHistory: response.problems,
            historyTotal: response.total,
            isLoadingHistory: false,
          });
        } catch (error) {
          console.log("Failed to fetch history:", error);
          set({ isLoadingHistory: false });
        }
      },

      fetchStats: async () => {
        set({ isLoadingStats: true });
        try {
          const response = await api.get<GetStatsResponse>("/api/problems/stats");
          set({
            profile: response.profile,
            recentActivity: response.recentActivity,
            fieldStats: response.fieldStats,
            isLoadingStats: false,
          });
        } catch (error) {
          console.log("Failed to fetch stats:", error);
          set({ isLoadingStats: false });
        }
      },

      reset: () => {
        set(initialState);
      },
    }),
    {
      name: "problemforge-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
