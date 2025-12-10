import React, { useEffect, useCallback, useState } from "react";
import { View, Text, Pressable, FlatList, RefreshControl, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { CheckCircle, XCircle, Clock, ChevronRight, Filter } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { format } from "date-fns";

import type { BottomTabScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import type { Problem } from "@/shared/contracts";

type Props = BottomTabScreenProps<"HistoryTab">;

const difficultyColors = {
  EASY: "#10B981",
  MEDIUM: "#F59E0B",
  HARD: "#F43F5E",
};

export default function HistoryScreen({ navigation }: Props) {
  const problemHistory = useAppStore((s) => s.problemHistory);
  const historyTotal = useAppStore((s) => s.historyTotal);
  const isLoadingHistory = useAppStore((s) => s.isLoadingHistory);
  const fetchHistory = useAppStore((s) => s.fetchHistory);

  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchHistory(filter ? { difficulty: filter } : undefined);
    setRefreshing(false);
  }, [fetchHistory, filter]);

  const handleFilterPress = (difficulty: string | null) => {
    Haptics.selectionAsync();
    setFilter(difficulty);
    fetchHistory(difficulty ? { difficulty } : undefined);
  };

  const handleProblemPress = (problem: Problem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("ProblemDetail", { problemId: problem.id });
  };

  const renderProblemItem = ({ item, index }: { item: Problem; index: number }) => {
    const diffColor = difficultyColors[item.difficulty as keyof typeof difficultyColors];

    return (
      <Animated.View entering={FadeInDown.delay(index * 50)}>
        <Pressable
          onPress={() => handleProblemPress(item)}
          className="bg-slate-800/50 rounded-xl p-4 mb-3 active:opacity-80"
        >
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-3">
              <View className="flex-row items-center mb-2">
                <View
                  className="px-2 py-1 rounded-md mr-2"
                  style={{ backgroundColor: `${diffColor}20` }}
                >
                  <Text style={{ color: diffColor, fontSize: 12, fontWeight: "600" }}>
                    {item.difficulty}
                  </Text>
                </View>
                <Text className="text-slate-500 text-xs">{item.field}</Text>
              </View>
              <Text className="text-white text-sm" numberOfLines={2}>
                {item.statement}
              </Text>
              <View className="flex-row items-center mt-2">
                <Clock size={12} color="#64748B" />
                <Text className="text-slate-500 text-xs ml-1">
                  {format(new Date(item.createdAt), "MMM d, yyyy")}
                </Text>
                {item.timeTaken && (
                  <Text className="text-slate-500 text-xs ml-3">
                    {Math.floor(item.timeTaken / 60)}m {item.timeTaken % 60}s
                  </Text>
                )}
              </View>
            </View>
            <View className="items-center">
              {item.status === "completed" ? (
                item.isCorrect ? (
                  <CheckCircle size={24} color="#10B981" />
                ) : (
                  <XCircle size={24} color="#F43F5E" />
                )
              ) : (
                <ChevronRight size={24} color="#64748B" />
              )}
              {item.pointsAwarded > 0 && (
                <Text className="text-indigo-400 text-xs mt-1">+{item.pointsAwarded}</Text>
              )}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <SafeAreaView edges={["top"]} className="flex-1">
          {/* Header */}
          <View className="px-6 pt-4 pb-4">
            <Text className="text-white text-2xl font-bold mb-1">Problem History</Text>
            <Text className="text-slate-400 text-sm">{historyTotal} problems attempted</Text>
          </View>

          {/* Filter Tabs */}
          <View className="flex-row px-6 mb-4">
            <Pressable
              onPress={() => handleFilterPress(null)}
              className={`px-4 py-2 rounded-lg mr-2 ${
                filter === null ? "bg-indigo-600" : "bg-slate-800"
              }`}
            >
              <Text className="text-white text-sm">All</Text>
            </Pressable>
            {["EASY", "MEDIUM", "HARD"].map((diff) => (
              <Pressable
                key={diff}
                onPress={() => handleFilterPress(diff)}
                className={`px-4 py-2 rounded-lg mr-2 ${
                  filter === diff ? "bg-indigo-600" : "bg-slate-800"
                }`}
              >
                <Text className="text-white text-sm">{diff}</Text>
              </Pressable>
            ))}
          </View>

          {/* Problem List */}
          {isLoadingHistory && problemHistory.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color="#6366F1" />
            </View>
          ) : problemHistory.length === 0 ? (
            <View className="flex-1 items-center justify-center px-6">
              <Filter size={48} color="#64748B" />
              <Text className="text-slate-400 text-center mt-4">
                No problems yet. Start solving to build your history!
              </Text>
            </View>
          ) : (
            <FlatList
              data={problemHistory}
              keyExtractor={(item) => item.id}
              renderItem={renderProblemItem}
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor="#6366F1"
                />
              }
            />
          )}
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
