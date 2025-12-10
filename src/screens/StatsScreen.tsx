import React, { useEffect, useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { Flame, Trophy, Target, Zap } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { BottomTabScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";

type Props = BottomTabScreenProps<"StatsTab">;

export default function StatsScreen(_props: Props) {
  const profile = useAppStore((s) => s.profile);
  const recentActivity = useAppStore((s) => s.recentActivity);
  const fieldStats = useAppStore((s) => s.fieldStats);
  const fetchStats = useAppStore((s) => s.fetchStats);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStats();
    setRefreshing(false);
  }, [fetchStats]);

  const maxActivityCount = Math.max(...recentActivity.map((a) => a.count), 1);

  const easyRate =
    profile && profile.easyTotal > 0
      ? Math.round((profile.easyCorrect / profile.easyTotal) * 100)
      : 0;
  const mediumRate =
    profile && profile.mediumTotal > 0
      ? Math.round((profile.mediumCorrect / profile.mediumTotal) * 100)
      : 0;
  const hardRate =
    profile && profile.hardTotal > 0
      ? Math.round((profile.hardCorrect / profile.hardTotal) * 100)
      : 0;

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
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
              <Text className="text-white text-2xl font-bold">Your Statistics</Text>
              <Text className="text-slate-400 text-sm">Track your progress</Text>
            </View>

            {/* Overview Stats */}
            <Animated.View entering={FadeInDown.delay(100)} className="px-6 mb-6">
              <View className="flex-row flex-wrap">
                <View className="w-1/2 pr-2 mb-4">
                  <View className="bg-slate-800/50 rounded-xl p-4">
                    <View className="flex-row items-center mb-2">
                      <Trophy size={20} color="#F59E0B" />
                      <Text className="text-slate-400 text-sm ml-2">Total Points</Text>
                    </View>
                    <Text className="text-white text-3xl font-bold">
                      {profile?.totalPoints ?? 0}
                    </Text>
                  </View>
                </View>
                <View className="w-1/2 pl-2 mb-4">
                  <View className="bg-slate-800/50 rounded-xl p-4">
                    <View className="flex-row items-center mb-2">
                      <Target size={20} color="#10B981" />
                      <Text className="text-slate-400 text-sm ml-2">Problems Solved</Text>
                    </View>
                    <Text className="text-white text-3xl font-bold">
                      {profile?.totalSolved ?? 0}
                    </Text>
                  </View>
                </View>
                <View className="w-1/2 pr-2">
                  <View className="bg-slate-800/50 rounded-xl p-4">
                    <View className="flex-row items-center mb-2">
                      <Flame size={20} color="#F43F5E" />
                      <Text className="text-slate-400 text-sm ml-2">Current Streak</Text>
                    </View>
                    <Text className="text-white text-3xl font-bold">
                      {profile?.currentStreak ?? 0}
                    </Text>
                  </View>
                </View>
                <View className="w-1/2 pl-2">
                  <View className="bg-slate-800/50 rounded-xl p-4">
                    <View className="flex-row items-center mb-2">
                      <Zap size={20} color="#6366F1" />
                      <Text className="text-slate-400 text-sm ml-2">Best Streak</Text>
                    </View>
                    <Text className="text-white text-3xl font-bold">
                      {profile?.longestStreak ?? 0}
                    </Text>
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Weekly Activity */}
            <Animated.View entering={FadeInDown.delay(200)} className="px-6 mb-6">
              <Text className="text-white text-lg font-semibold mb-4">Weekly Activity</Text>
              <View className="bg-slate-800/50 rounded-xl p-4">
                <View className="flex-row justify-between items-end h-32">
                  {recentActivity.map((activity, index) => {
                    const height =
                      activity.count > 0
                        ? Math.max((activity.count / maxActivityCount) * 100, 10)
                        : 4;
                    const dayName = new Date(activity.date).toLocaleDateString("en-US", {
                      weekday: "short",
                    });
                    return (
                      <View key={activity.date} className="items-center flex-1">
                        <View
                          className="w-8 rounded-t-md"
                          style={{
                            height,
                            backgroundColor: activity.count > 0 ? "#6366F1" : "#334155",
                          }}
                        />
                        <Text className="text-slate-500 text-xs mt-2">{dayName}</Text>
                        <Text className="text-slate-400 text-xs">{activity.count}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </Animated.View>

            {/* Success Rate by Difficulty */}
            <Animated.View entering={FadeInDown.delay(300)} className="px-6 mb-6">
              <Text className="text-white text-lg font-semibold mb-4">Success Rate</Text>
              <View className="bg-slate-800/50 rounded-xl p-4">
                {/* Easy */}
                <View className="mb-4">
                  <View className="flex-row justify-between mb-2">
                    <Text className="text-emerald-400 font-medium">Easy</Text>
                    <Text className="text-white">
                      {profile?.easyCorrect ?? 0}/{profile?.easyTotal ?? 0} ({easyRate}%)
                    </Text>
                  </View>
                  <View className="bg-slate-700 rounded-full h-2">
                    <View
                      className="bg-emerald-500 rounded-full h-2"
                      style={{ width: `${easyRate}%` }}
                    />
                  </View>
                </View>

                {/* Medium */}
                <View className="mb-4">
                  <View className="flex-row justify-between mb-2">
                    <Text className="text-amber-400 font-medium">Medium</Text>
                    <Text className="text-white">
                      {profile?.mediumCorrect ?? 0}/{profile?.mediumTotal ?? 0} ({mediumRate}%)
                    </Text>
                  </View>
                  <View className="bg-slate-700 rounded-full h-2">
                    <View
                      className="bg-amber-500 rounded-full h-2"
                      style={{ width: `${mediumRate}%` }}
                    />
                  </View>
                </View>

                {/* Hard */}
                <View>
                  <View className="flex-row justify-between mb-2">
                    <Text className="text-rose-400 font-medium">Hard</Text>
                    <Text className="text-white">
                      {profile?.hardCorrect ?? 0}/{profile?.hardTotal ?? 0} ({hardRate}%)
                    </Text>
                  </View>
                  <View className="bg-slate-700 rounded-full h-2">
                    <View
                      className="bg-rose-500 rounded-full h-2"
                      style={{ width: `${hardRate}%` }}
                    />
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Performance by Field */}
            {fieldStats.length > 0 && (
              <Animated.View entering={FadeInDown.delay(400)} className="px-6 mb-6">
                <Text className="text-white text-lg font-semibold mb-4">By Topic</Text>
                <View className="bg-slate-800/50 rounded-xl p-4">
                  {fieldStats.map((stat, index) => {
                    const rate =
                      stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                    return (
                      <View
                        key={stat.field}
                        className={`${index < fieldStats.length - 1 ? "mb-4" : ""}`}
                      >
                        <View className="flex-row justify-between mb-2">
                          <Text className="text-white font-medium">{stat.field}</Text>
                          <Text className="text-slate-400">
                            {stat.correct}/{stat.total} ({rate}%)
                          </Text>
                        </View>
                        <View className="bg-slate-700 rounded-full h-2">
                          <View
                            className="bg-indigo-500 rounded-full h-2"
                            style={{ width: `${rate}%` }}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            )}
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
