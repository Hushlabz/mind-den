import React, { useState, useEffect } from "react";
import { View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { RootStackScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import { occupations, interestAreas } from "@/shared/contracts";

type Props = RootStackScreenProps<"EditProfile">;

export default function EditProfileScreen({ navigation }: Props) {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);

  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [learningGoal, setLearningGoal] = useState(profile?.learningGoal || "");
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile?.interests || []);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (profile) {
      setOccupation(profile.occupation);
      setLearningGoal(profile.learningGoal);
      setSelectedInterests(profile.interests);
    }
  }, [profile]);

  const toggleInterest = (interest: string) => {
    Haptics.selectionAsync();
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleSave = async () => {
    if (!occupation || !learningGoal || selectedInterests.length === 0) {
      Alert.alert("Missing Information", "Please fill in all fields and select at least one interest.");
      return;
    }

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const success = await updateProfile({
      occupation,
      learningGoal,
      interests: selectedInterests,
    });

    setIsSubmitting(false);

    if (success) {
      navigation.goBack();
    } else {
      Alert.alert("Error", "Failed to update profile. Please try again.");
    }
  };

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Occupation */}
          <Animated.View entering={FadeInDown.delay(100)} className="mb-6">
            <Text className="text-white font-semibold mb-3">What do you do?</Text>
            <View className="flex-row flex-wrap">
              {occupations.map((occ) => (
                <Pressable
                  key={occ}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setOccupation(occ);
                  }}
                  className={`mr-2 mb-2 px-4 py-2 rounded-xl border ${
                    occupation === occ
                      ? "bg-indigo-600/20 border-indigo-500"
                      : "bg-slate-800/50 border-slate-700"
                  }`}
                >
                  <Text className={occupation === occ ? "text-indigo-400" : "text-white"}>
                    {occ}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>

          {/* Learning Goal */}
          <Animated.View entering={FadeInDown.delay(200)} className="mb-6">
            <Text className="text-white font-semibold mb-3">What are you learning?</Text>
            <TextInput
              value={learningGoal}
              onChangeText={setLearningGoal}
              placeholder="e.g., Machine learning fundamentals..."
              placeholderTextColor="#64748B"
              multiline
              numberOfLines={3}
              className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white"
              style={{ minHeight: 80, textAlignVertical: "top" }}
            />
          </Animated.View>

          {/* Interests */}
          <Animated.View entering={FadeInDown.delay(300)} className="mb-6">
            <Text className="text-white font-semibold mb-3">Your interests</Text>
            <View className="flex-row flex-wrap">
              {interestAreas.map((interest) => {
                const isSelected = selectedInterests.includes(interest);
                return (
                  <Pressable
                    key={interest}
                    onPress={() => toggleInterest(interest)}
                    className={`mr-2 mb-3 px-4 py-3 rounded-xl border flex-row items-center ${
                      isSelected
                        ? "bg-indigo-600/20 border-indigo-500"
                        : "bg-slate-800/50 border-slate-700"
                    }`}
                  >
                    {isSelected && (
                      <Check size={16} color="#818CF8" style={{ marginRight: 6 }} />
                    )}
                    <Text className={isSelected ? "text-indigo-400" : "text-white"}>
                      {interest}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          {/* Save Button */}
          <Animated.View entering={FadeInDown.delay(400)}>
            <Pressable
              onPress={handleSave}
              disabled={isSubmitting}
              className={`py-4 rounded-xl ${isSubmitting ? "bg-slate-700" : "bg-indigo-600"}`}
            >
              <Text className="text-white text-center font-semibold text-lg">
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
}
