import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { X, Lightbulb, SkipForward, Send, CheckCircle, XCircle } from "lucide-react-native";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";

import type { RootStackScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";

type Props = RootStackScreenProps<"Problem">;

const difficultyColors = {
  EASY: { bg: ["#10B981", "#059669"], text: "#10B981" },
  MEDIUM: { bg: ["#F59E0B", "#D97706"], text: "#F59E0B" },
  HARD: { bg: ["#F43F5E", "#E11D48"], text: "#F43F5E" },
};

export default function ProblemScreen({ navigation, route }: Props) {
  const { difficulty } = route.params;
  const colors = difficultyColors[difficulty];

  const currentProblem = useAppStore((s) => s.currentProblem);
  const isGeneratingProblem = useAppStore((s) => s.isGeneratingProblem);
  const generateProblem = useAppStore((s) => s.generateProblem);
  const submitAnswer = useAppStore((s) => s.submitAnswer);
  const skipProblem = useAppStore((s) => s.skipProblem);
  const clearCurrentProblem = useAppStore((s) => s.clearCurrentProblem);

  const [userAnswer, setUserAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{
    isCorrect: boolean;
    explanation: string;
    correctAnswer: string;
    pointsAwarded: number;
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Generate problem on mount
  useEffect(() => {
    generateProblem(difficulty);
    startTimeRef.current = Date.now();

    return () => {
      clearCurrentProblem();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [difficulty, generateProblem, clearCurrentProblem]);

  // Timer
  useEffect(() => {
    if (currentProblem && !result) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentProblem, result]);

  const handleTimeUp = async () => {
    if (!currentProblem) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    const timeTaken = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const response = await submitAnswer("", timeTaken, hintsUsed);

    if (response) {
      setResult({
        isCorrect: false,
        explanation: response.explanation,
        correctAnswer: response.correctAnswer,
        pointsAwarded: 0,
      });
    }
  };

  const handleSubmit = async () => {
    if (!userAnswer.trim() || !currentProblem || isSubmitting) return;

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const timeTaken = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const response = await submitAnswer(userAnswer, timeTaken, hintsUsed);

    if (response) {
      if (timerRef.current) clearInterval(timerRef.current);

      setResult({
        isCorrect: response.isCorrect,
        explanation: response.explanation,
        correctAnswer: response.correctAnswer,
        pointsAwarded: response.pointsAwarded,
      });

      Haptics.notificationAsync(
        response.isCorrect
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Error
      );
    }

    setIsSubmitting(false);
  };

  const handleHint = () => {
    if (!currentProblem || hintsUsed >= currentProblem.hints.length) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setHintsUsed((prev) => prev + 1);
    setShowHint(true);
  };

  const handleSkip = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await skipProblem();
    setUserAnswer("");
    setTimeLeft(120);
    setHintsUsed(0);
    setShowHint(false);
    setResult(null);
    startTimeRef.current = Date.now();
    generateProblem(difficulty);
  };

  const handleTryAnother = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUserAnswer("");
    setTimeLeft(120);
    setHintsUsed(0);
    setShowHint(false);
    setResult(null);
    startTimeRef.current = Date.now();
    generateProblem(difficulty);
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <SafeAreaView edges={["top", "bottom"]} className="flex-1">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between px-6 py-4">
              <Pressable onPress={handleClose} className="p-2 -ml-2">
                <X size={24} color="#fff" />
              </Pressable>
              <View className="flex-row items-center">
                <View
                  className="px-3 py-1 rounded-full mr-3"
                  style={{ backgroundColor: `${colors.text}20` }}
                >
                  <Text style={{ color: colors.text, fontWeight: "600" }}>{difficulty}</Text>
                </View>
                <View
                  className={`px-3 py-1 rounded-full ${
                    timeLeft <= 30 ? "bg-rose-600" : "bg-slate-800"
                  }`}
                >
                  <Text className="text-white font-mono font-semibold">
                    {formatTime(timeLeft)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Content */}
            <ScrollView
              className="flex-1 px-6"
              contentContainerStyle={{ paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            >
              {isGeneratingProblem ? (
                <View className="flex-1 items-center justify-center py-20">
                  <ActivityIndicator size="large" color="#6366F1" />
                  <Text className="text-slate-400 mt-4">Generating problem...</Text>
                </View>
              ) : currentProblem ? (
                <Animated.View entering={FadeInDown}>
                  {/* Problem Field */}
                  <Text className="text-indigo-400 text-sm mb-2">{currentProblem.field}</Text>

                  {/* Problem Statement */}
                  <View className="bg-slate-800/50 rounded-xl p-4 mb-6">
                    <Text className="text-white text-lg leading-relaxed">
                      {currentProblem.statement}
                    </Text>
                  </View>

                  {/* Hints */}
                  {showHint && hintsUsed > 0 && (
                    <Animated.View entering={FadeIn} className="mb-6">
                      {currentProblem.hints.slice(0, hintsUsed).map((hint, index) => (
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

                  {/* Result */}
                  {result && (
                    <Animated.View entering={FadeIn} className="mb-6">
                      <View
                        className={`rounded-xl p-4 mb-4 ${
                          result.isCorrect
                            ? "bg-emerald-900/20 border border-emerald-600/30"
                            : "bg-rose-900/20 border border-rose-600/30"
                        }`}
                      >
                        <View className="flex-row items-center mb-2">
                          {result.isCorrect ? (
                            <>
                              <CheckCircle size={24} color="#10B981" />
                              <Text className="text-emerald-400 text-xl font-bold ml-2">
                                Correct! +{result.pointsAwarded} pts
                              </Text>
                            </>
                          ) : (
                            <>
                              <XCircle size={24} color="#F43F5E" />
                              <Text className="text-rose-400 text-xl font-bold ml-2">
                                {timeLeft === 0 ? "Time's Up!" : "Incorrect"}
                              </Text>
                            </>
                          )}
                        </View>
                        <Text className="text-slate-300 mb-2">
                          <Text className="font-semibold">Correct Answer: </Text>
                          {result.correctAnswer}
                        </Text>
                      </View>

                      <View className="bg-slate-800/50 rounded-xl p-4">
                        <Text className="text-white font-semibold mb-2">Explanation</Text>
                        <Text className="text-slate-300 leading-relaxed">
                          {result.explanation}
                        </Text>
                      </View>
                    </Animated.View>
                  )}

                  {/* Answer Input */}
                  {!result && (
                    <View className="mb-6">
                      <Text className="text-white font-semibold mb-2">Your Answer</Text>
                      <TextInput
                        value={userAnswer}
                        onChangeText={setUserAnswer}
                        placeholder="Enter your answer..."
                        placeholderTextColor="#64748B"
                        className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-lg"
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                    </View>
                  )}
                </Animated.View>
              ) : null}
            </ScrollView>

            {/* Bottom Actions */}
            {currentProblem && (
              <View className="px-6 pb-4">
                {!result ? (
                  <View className="flex-row">
                    <Pressable
                      onPress={handleHint}
                      disabled={hintsUsed >= currentProblem.hints.length}
                      className={`flex-1 mr-2 py-3 rounded-xl flex-row items-center justify-center ${
                        hintsUsed >= currentProblem.hints.length
                          ? "bg-slate-800/30"
                          : "bg-slate-800"
                      }`}
                    >
                      <Lightbulb
                        size={18}
                        color={hintsUsed >= currentProblem.hints.length ? "#475569" : "#F59E0B"}
                      />
                      <Text
                        className={`ml-2 font-semibold ${
                          hintsUsed >= currentProblem.hints.length
                            ? "text-slate-600"
                            : "text-white"
                        }`}
                      >
                        Hint ({hintsUsed}/{currentProblem.hints.length})
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleSkip}
                      className="flex-1 mx-1 py-3 rounded-xl bg-slate-800 flex-row items-center justify-center"
                    >
                      <SkipForward size={18} color="#64748B" />
                      <Text className="text-slate-400 ml-2 font-semibold">Skip</Text>
                    </Pressable>

                    <Pressable
                      onPress={handleSubmit}
                      disabled={!userAnswer.trim() || isSubmitting}
                      className={`flex-1 ml-2 py-3 rounded-xl flex-row items-center justify-center ${
                        userAnswer.trim() && !isSubmitting ? "bg-indigo-600" : "bg-slate-800/30"
                      }`}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <>
                          <Send size={18} color={userAnswer.trim() ? "#fff" : "#475569"} />
                          <Text
                            className={`ml-2 font-semibold ${
                              userAnswer.trim() ? "text-white" : "text-slate-600"
                            }`}
                          >
                            Submit
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={handleTryAnother}
                    className="py-4 rounded-xl bg-indigo-600"
                  >
                    <Text className="text-white text-center font-semibold text-lg">
                      Try Another Problem
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
