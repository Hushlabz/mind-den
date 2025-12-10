import React, { useEffect, useCallback } from "react";
import { View, Text, Pressable, ScrollView, RefreshControl } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Flame, Target, CheckCircle, Edit3 } from "lucide-react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import type { BottomTabScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import { useSession } from "@/lib/useSession";
import type { Difficulty } from "@/shared/contracts";

type Props = BottomTabScreenProps<"HomeTab">;

export default function HomeScreen({ navigation }: Props) {
  const { data, isPending: isSessionLoading } = useSession();
  const session = data;
  const profile = useAppStore((s) => s.profile);
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);
  const fetchProfile = useAppStore((s) => s.fetchProfile);
  const isLoadingProfile = useAppStore((s) => s.isLoadingProfile);

  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    if (session && !isSessionLoading) {
      fetchProfile();
    }
  }, [session, isSessionLoading, fetchProfile]);

  useEffect(() => {
    if (session && !isSessionLoading && !hasCompletedOnboarding && !isLoadingProfile && !profile) {
      navigation.navigate("Onboarding");
    }
  }, [session, isSessionLoading, hasCompletedOnboarding, isLoadingProfile, profile, navigation]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  }, [fetchProfile]);

  const handleDifficultyPress = (difficulty: Difficulty) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    navigation.navigate("Problem", { difficulty });
  };

  const handleLogin = () => {
    navigation.navigate("LoginModalScreen");
  };

  const accuracyRate =
    profile && profile.totalSolved > 0
      ? Math.round(
          ((profile.easyCorrect + profile.mediumCorrect + profile.hardCorrect) /
            (profile.easyTotal + profile.mediumTotal + profile.hardTotal || 1)) *
            100
        )
      : 0;

  if (!session && !isSessionLoading) {
    return (
      <View className="flex-1 bg-slate-900">
        <LinearGradient
          colors={["#0F172A", "#1E1B4B", "#0F172A"]}
          style={{ flex: 1 }}
        >
          <SafeAreaView edges={["top"]} className="flex-1">
            <View className="flex-1 items-center justify-center px-6">
              <Animated.View entering={FadeInDown.delay(100)}>
                <Text className="text-5xl font-bold text-white text-center mb-2">
                  ProblemForge
                </Text>
                <Text className="text-lg text-slate-400 text-center mb-12">
                  AI-Powered Problem Solving
                </Text>
              </Animated.View>

              <Animated.View entering={FadeInUp.delay(300)} className="w-full">
                <Pressable
                  onPress={handleLogin}
                  className="bg-indigo-600 rounded-2xl py-4 px-8 active:opacity-80"
                >
                  <Text className="text-white text-lg font-semibold text-center">
                    Sign In to Get Started
                  </Text>
                </Pressable>
              </Animated.View>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient
        colors={["#0F172A", "#1E1B4B", "#0F172A"]}
        style={{ flex: 1 }}
      >
        <SafeAreaView edges={["top"]} className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 100 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />
            }
          >
            {/* Header */}
            <View className="px-6 pt-4 pb-6">
              <Animated.View entering={FadeInDown.delay(100)}>
                <Text className="text-slate-400 text-base">Welcome back,</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-white text-3xl font-bold">
                    {session?.user?.name || "Problem Solver"}
                  </Text>
                  <Pressable
                    onPress={() => navigation.navigate("EditProfile")}
                    className="bg-slate-800/50 p-2 rounded-xl active:opacity-70"
                  >
                    <Edit3 size={20} color="#6366F1" />
                  </Pressable>
                </View>
              </Animated.View>
            </View>

            {/* Stats Row */}
            <Animated.View
              entering={FadeInDown.delay(200)}
              className="flex-row px-6 mb-8"
            >
              <View className="flex-1 bg-slate-800/50 rounded-2xl p-4 mr-2">
                <View className="flex-row items-center mb-1">
                  <Flame size={18} color="#F59E0B" />
                  <Text className="text-slate-400 text-sm ml-2">Streak</Text>
                </View>
                <Text className="text-white text-2xl font-bold">
                  {profile?.currentStreak ?? 0}
                </Text>
              </View>
              <View className="flex-1 bg-slate-800/50 rounded-2xl p-4 mx-1">
                <View className="flex-row items-center mb-1">
                  <Target size={18} color="#10B981" />
                  <Text className="text-slate-400 text-sm ml-2">Solved</Text>
                </View>
                <Text className="text-white text-2xl font-bold">
                  {profile?.totalSolved ?? 0}
                </Text>
              </View>
              <View className="flex-1 bg-slate-800/50 rounded-2xl p-4 ml-2">
                <View className="flex-row items-center mb-1">
                  <CheckCircle size={18} color="#6366F1" />
                  <Text className="text-slate-400 text-sm ml-2">Accuracy</Text>
                </View>
                <Text className="text-white text-2xl font-bold">{accuracyRate}%</Text>
              </View>
            </Animated.View>

            {/* Difficulty Selection */}
            <View className="px-6">
              <Animated.Text
                entering={FadeInDown.delay(300)}
                className="text-white text-xl font-bold mb-4"
              >
                Choose Difficulty
              </Animated.Text>

              {/* Easy Button */}
              <Animated.View entering={FadeInDown.delay(400)}>
                <Pressable
                  onPress={() => handleDifficultyPress("EASY")}
                  className="mb-4 active:scale-98"
                >
                  <LinearGradient
                    colors={["#10B981", "#059669"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: 20, padding: 24 }}
                  >
                    <Text className="text-white text-2xl font-bold mb-1">EASY</Text>
                    <Text className="text-white/80 text-sm">
                      Basic concepts, 1-2 step problems
                    </Text>
                    <Text className="text-white/60 text-xs mt-2">+10 points</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>

              {/* Medium Button */}
              <Animated.View entering={FadeInDown.delay(500)}>
                <Pressable
                  onPress={() => handleDifficultyPress("MEDIUM")}
                  className="mb-4 active:scale-98"
                >
                  <LinearGradient
                    colors={["#F59E0B", "#D97706"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: 20, padding: 24 }}
                  >
                    <Text className="text-white text-2xl font-bold mb-1">MEDIUM</Text>
                    <Text className="text-white/80 text-sm">
                      Multi-step problems, combined concepts
                    </Text>
                    <Text className="text-white/60 text-xs mt-2">+25 points</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>

              {/* Hard Button */}
              <Animated.View entering={FadeInDown.delay(600)}>
                <Pressable
                  onPress={() => handleDifficultyPress("HARD")}
                  className="mb-4 active:scale-98"
                >
                  <LinearGradient
                    colors={["#F43F5E", "#E11D48"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: 20, padding: 24 }}
                  >
                    <Text className="text-white text-2xl font-bold mb-1">HARD</Text>
                    <Text className="text-white/80 text-sm">
                      Advanced concepts, complex reasoning
                    </Text>
                    <Text className="text-white/60 text-xs mt-2">+50 points</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            </View>

            {/* Level Progress */}
            {profile && (
              <Animated.View entering={FadeInDown.delay(700)} className="px-6 mt-4">
                <View className="bg-slate-800/50 rounded-2xl p-4">
                  <View className="flex-row justify-between items-center mb-2">
                    <Text className="text-white font-semibold">Level: {profile.level}</Text>
                    <Text className="text-indigo-400 font-bold">
                      {profile.totalPoints} pts
                    </Text>
                  </View>
                  <View className="bg-slate-700 rounded-full h-2">
                    <View
                      className="bg-indigo-500 rounded-full h-2"
                      style={{
                        width: `${Math.min((profile.totalPoints % 500) / 5, 100)}%`,
                      }}
                    />
                  </View>
                </View>
              </Animated.View>
            )}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
