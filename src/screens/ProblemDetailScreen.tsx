import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Heart, CheckCircle, XCircle, Clock, Lightbulb } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { format } from "date-fns";

import type { RootStackScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import type { Problem } from "@/shared/contracts";

type Props = RootStackScreenProps<"ProblemDetail">;

const difficultyColors = {
  EASY: "#10B981",
  MEDIUM: "#F59E0B",
  HARD: "#F43F5E",
};

export default function ProblemDetailScreen({ route }: Props) {
  const { problemId } = route.params;
  const problemHistory = useAppStore((s) => s.problemHistory);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const fetchHistory = useAppStore((s) => s.fetchHistory);

  const [problem, setProblem] = useState<Problem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const found = problemHistory.find((p) => p.id === problemId);
    if (found) {
      setProblem(found);
      setIsLoading(false);
    } else {
      fetchHistory().then(() => {
        setIsLoading(false);
      });
    }
  }, [problemId, problemHistory, fetchHistory]);

  useEffect(() => {
    const found = problemHistory.find((p) => p.id === problemId);
    if (found) {
      setProblem(found);
    }
  }, [problemHistory, problemId]);

  const handleToggleFavorite = async () => {
    if (!problem) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await toggleFavorite(problem.id);
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-slate-900 items-center justify-center">
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  if (!problem) {
    return (
      <View className="flex-1 bg-slate-900 items-center justify-center">
        <Text className="text-slate-400">Problem not found</Text>
      </View>
    );
  }

  const diffColor = difficultyColors[problem.difficulty as keyof typeof difficultyColors];

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Info */}
          <Animated.View entering={FadeInDown.delay(100)} className="flex-row items-center mb-4">
            <View
              className="px-3 py-1 rounded-lg mr-3"
              style={{ backgroundColor: `${diffColor}20` }}
            >
              <Text style={{ color: diffColor, fontWeight: "600" }}>{problem.difficulty}</Text>
            </View>
            <Text className="text-slate-400 flex-1">{problem.field}</Text>
            <Pressable onPress={handleToggleFavorite} className="p-2">
              <Heart
                size={24}
                color={problem.isFavorite ? "#F43F5E" : "#64748B"}
                fill={problem.isFavorite ? "#F43F5E" : "transparent"}
              />
            </Pressable>
          </Animated.View>

          {/* Result Badge */}
          {problem.status === "completed" && (
            <Animated.View entering={FadeInDown.delay(150)} className="mb-4">
              <View
                className={`flex-row items-center p-3 rounded-xl ${
                  problem.isCorrect
                    ? "bg-emerald-900/20 border border-emerald-600/30"
                    : "bg-rose-900/20 border border-rose-600/30"
                }`}
              >
                {problem.isCorrect ? (
                  <>
                    <CheckCircle size={20} color="#10B981" />
                    <Text className="text-emerald-400 font-semibold ml-2">
                      Correct! +{problem.pointsAwarded} pts
                    </Text>
                  </>
                ) : (
                  <>
                    <XCircle size={20} color="#F43F5E" />
                    <Text className="text-rose-400 font-semibold ml-2">Incorrect</Text>
                  </>
                )}
              </View>
            </Animated.View>
          )}

          {/* Problem Statement */}
          <Animated.View entering={FadeInDown.delay(200)} className="mb-6">
            <Text className="text-white font-semibold mb-2">Problem</Text>
            <View className="bg-slate-800/50 rounded-xl p-4">
              <Text className="text-white text-lg leading-relaxed">{problem.statement}</Text>
            </View>
          </Animated.View>

          {/* Your Answer */}
          {problem.userAnswer && (
            <Animated.View entering={FadeInDown.delay(250)} className="mb-6">
              <Text className="text-white font-semibold mb-2">Your Answer</Text>
              <View className="bg-slate-800/50 rounded-xl p-4">
                <Text className="text-slate-300">{problem.userAnswer}</Text>
              </View>
            </Animated.View>
          )}

          {/* Correct Answer */}
          <Animated.View entering={FadeInDown.delay(300)} className="mb-6">
            <Text className="text-white font-semibold mb-2">Correct Answer</Text>
            <View className="bg-emerald-900/20 border border-emerald-600/30 rounded-xl p-4">
              <Text className="text-emerald-300 text-lg font-semibold">
                {problem.correctAnswer}
              </Text>
            </View>
          </Animated.View>

          {/* Explanation */}
          <Animated.View entering={FadeInDown.delay(350)} className="mb-6">
            <Text className="text-white font-semibold mb-2">Explanation</Text>
            <View className="bg-slate-800/50 rounded-xl p-4">
              <Text className="text-slate-300 leading-relaxed">{problem.explanation}</Text>
            </View>
          </Animated.View>

          {/* Hints */}
          {problem.hints.length > 0 && (
            <Animated.View entering={FadeInDown.delay(400)} className="mb-6">
              <Text className="text-white font-semibold mb-2">Hints</Text>
              {problem.hints.map((hint, index) => (
                <View
                  key={index}
                  className="bg-amber-900/20 border border-amber-600/30 rounded-xl p-4 mb-2"
                >
                  <View className="flex-row items-center mb-1">
                    <Lightbulb size={16} color="#F59E0B" />
                    <Text className="text-amber-400 text-sm ml-2 font-semibold">
                      Hint {index + 1}
                    </Text>
                  </View>
                  <Text className="text-amber-200">{hint}</Text>
                </View>
              ))}
            </Animated.View>
          )}

          {/* Stats */}
          <Animated.View entering={FadeInDown.delay(450)}>
            <Text className="text-white font-semibold mb-2">Details</Text>
            <View className="bg-slate-800/50 rounded-xl p-4">
              <View className="flex-row items-center mb-3">
                <Clock size={16} color="#64748B" />
                <Text className="text-slate-400 ml-2">
                  {format(new Date(problem.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                </Text>
              </View>
              {problem.timeTaken && (
                <View className="flex-row items-center mb-3">
                  <Clock size={16} color="#64748B" />
                  <Text className="text-slate-400 ml-2">
                    Time taken: {Math.floor(problem.timeTaken / 60)}m {problem.timeTaken % 60}s
                  </Text>
                </View>
              )}
              {problem.hintsUsed > 0 && (
                <View className="flex-row items-center">
                  <Lightbulb size={16} color="#64748B" />
                  <Text className="text-slate-400 ml-2">
                    Hints used: {problem.hintsUsed}
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}
