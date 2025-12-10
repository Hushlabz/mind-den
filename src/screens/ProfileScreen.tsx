import React from "react";
import { View, Text, Pressable, ScrollView, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  User,
  ChevronRight,
  LogOut,
  Edit3,
  Award,
  Target,
  Flame,
} from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { BottomTabScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import { useSession } from "@/lib/useSession";
import { authClient } from "@/lib/authClient";

type Props = BottomTabScreenProps<"ProfileTab">;

export default function ProfileScreen({ navigation }: Props) {
  const { data } = useSession();
  const session = data;
  const profile = useAppStore((s) => s.profile);
  const reset = useAppStore((s) => s.reset);

  const handleEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EditProfile");
  };

  const handleSignOut = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await authClient.signOut();
          reset();
        },
      },
    ]);
  };

  const levelProgress = profile ? (profile.totalPoints % 500) / 5 : 0;
  const nextLevelPoints = profile ? 500 - (profile.totalPoints % 500) : 500;

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <SafeAreaView edges={["top"]} className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View className="px-6 pt-4 pb-6">
              <Text className="text-white text-2xl font-bold">Profile</Text>
            </View>

            {/* User Card */}
            <Animated.View entering={FadeInDown.delay(100)} className="px-6 mb-6">
              <View className="bg-slate-800/50 rounded-2xl p-6">
                <View className="flex-row items-center mb-4">
                  <View className="w-16 h-16 rounded-full bg-indigo-600 items-center justify-center mr-4">
                    <User size={32} color="#fff" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white text-xl font-bold">
                      {session?.user?.name || "Problem Solver"}
                    </Text>
                    <Text className="text-slate-400">{session?.user?.email}</Text>
                  </View>
                </View>

                {profile && (
                  <>
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center">
                        <Award size={18} color="#6366F1" />
                        <Text className="text-indigo-400 font-semibold ml-2">
                          {profile.level}
                        </Text>
                      </View>
                      <Text className="text-slate-400 text-sm">
                        {nextLevelPoints} pts to next level
                      </Text>
                    </View>
                    <View className="bg-slate-700 rounded-full h-2">
                      <View
                        className="bg-indigo-500 rounded-full h-2"
                        style={{ width: `${levelProgress}%` }}
                      />
                    </View>
                  </>
                )}
              </View>
            </Animated.View>

            {/* Stats Summary */}
            {profile && (
              <Animated.View entering={FadeInDown.delay(200)} className="px-6 mb-6">
                <View className="flex-row">
                  <View className="flex-1 bg-slate-800/50 rounded-xl p-4 mr-2">
                    <View className="flex-row items-center mb-1">
                      <Target size={16} color="#10B981" />
                      <Text className="text-slate-400 text-xs ml-1">Total Solved</Text>
                    </View>
                    <Text className="text-white text-2xl font-bold">{profile.totalSolved}</Text>
                  </View>
                  <View className="flex-1 bg-slate-800/50 rounded-xl p-4 mx-1">
                    <View className="flex-row items-center mb-1">
                      <Flame size={16} color="#F59E0B" />
                      <Text className="text-slate-400 text-xs ml-1">Best Streak</Text>
                    </View>
                    <Text className="text-white text-2xl font-bold">{profile.longestStreak}</Text>
                  </View>
                  <View className="flex-1 bg-slate-800/50 rounded-xl p-4 ml-2">
                    <View className="flex-row items-center mb-1">
                      <Award size={16} color="#6366F1" />
                      <Text className="text-slate-400 text-xs ml-1">Points</Text>
                    </View>
                    <Text className="text-white text-2xl font-bold">{profile.totalPoints}</Text>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* Interests */}
            {profile && profile.interests.length > 0 && (
              <Animated.View entering={FadeInDown.delay(300)} className="px-6 mb-6">
                <Text className="text-white font-semibold mb-3">Your Interests</Text>
                <View className="flex-row flex-wrap">
                  {profile.interests.map((interest) => (
                    <View
                      key={interest}
                      className="bg-indigo-600/20 border border-indigo-500/30 rounded-lg px-3 py-2 mr-2 mb-2"
                    >
                      <Text className="text-indigo-400 text-sm">{interest}</Text>
                    </View>
                  ))}
                </View>
              </Animated.View>
            )}

            {/* Menu Options */}
            <Animated.View entering={FadeInDown.delay(400)} className="px-6">
              <Pressable
                onPress={handleEditProfile}
                className="bg-slate-800/50 rounded-xl p-4 mb-3 flex-row items-center active:opacity-80"
              >
                <View className="w-10 h-10 rounded-full bg-indigo-600/20 items-center justify-center mr-3">
                  <Edit3 size={20} color="#6366F1" />
                </View>
                <View className="flex-1">
                  <Text className="text-white font-semibold">Edit Profile</Text>
                  <Text className="text-slate-400 text-sm">Update your interests and goals</Text>
                </View>
                <ChevronRight size={20} color="#64748B" />
              </Pressable>

              <Pressable
                onPress={handleSignOut}
                className="bg-slate-800/50 rounded-xl p-4 flex-row items-center active:opacity-80"
              >
                <View className="w-10 h-10 rounded-full bg-rose-600/20 items-center justify-center mr-3">
                  <LogOut size={20} color="#F43F5E" />
                </View>
                <View className="flex-1">
                  <Text className="text-rose-400 font-semibold">Sign Out</Text>
                  <Text className="text-slate-400 text-sm">Sign out of your account</Text>
                </View>
                <ChevronRight size={20} color="#64748B" />
              </Pressable>
            </Animated.View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
