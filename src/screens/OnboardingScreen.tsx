import React, { useState } from "react";
import { View, Text, Pressable, ScrollView, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Check } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import type { RootStackScreenProps } from "@/navigation/types";
import { useAppStore } from "@/state/appStore";
import { occupations, interestAreas } from "@/shared/contracts";

type Props = RootStackScreenProps<"Onboarding">;

export default function OnboardingScreen({ navigation }: Props) {
  const createProfile = useAppStore((s) => s.createProfile);

  const [step, setStep] = useState(1);
  const [occupation, setOccupation] = useState("");
  const [learningGoal, setLearningGoal] = useState("");
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleInterest = (interest: string) => {
    Haptics.selectionAsync();
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep((prev) => prev + 1);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep((prev) => prev - 1);
  };

  const handleSubmit = async () => {
    if (selectedInterests.length === 0) return;

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const success = await createProfile({
      occupation,
      learningGoal,
      interests: selectedInterests,
    });

    setIsSubmitting(false);

    if (success) {
      navigation.reset({
        index: 0,
        routes: [{ name: "Tabs" }],
      });
    }
  };

  const canProceedStep1 = occupation.length > 0;
  const canProceedStep2 = learningGoal.length > 0;
  const canSubmit = selectedInterests.length > 0;

  return (
    <View className="flex-1 bg-slate-900">
      <LinearGradient colors={["#0F172A", "#1E1B4B", "#0F172A"]} style={{ flex: 1 }}>
        <SafeAreaView edges={["top", "bottom"]} className="flex-1">
          {/* Progress Bar */}
          <View className="px-6 pt-4">
            <View className="flex-row">
              {[1, 2, 3].map((s) => (
                <View
                  key={s}
                  className={`flex-1 h-1 rounded-full mx-1 ${
                    s <= step ? "bg-indigo-500" : "bg-slate-700"
                  }`}
                />
              ))}
            </View>
          </View>

          <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
            {/* Step 1: Occupation */}
            {step === 1 && (
              <Animated.View entering={FadeInDown} className="py-8">
                <Text className="text-white text-3xl font-bold mb-2">
                  What do you do?
                </Text>
                <Text className="text-slate-400 mb-8">
                  Help us personalize your experience
                </Text>

                {occupations.map((occ) => (
                  <Pressable
                    key={occ}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setOccupation(occ);
                    }}
                    className={`mb-3 p-4 rounded-xl border ${
                      occupation === occ
                        ? "bg-indigo-600/20 border-indigo-500"
                        : "bg-slate-800/50 border-slate-700"
                    }`}
                  >
                    <Text
                      className={`text-lg ${
                        occupation === occ ? "text-indigo-400" : "text-white"
                      }`}
                    >
                      {occ}
                    </Text>
                  </Pressable>
                ))}
              </Animated.View>
            )}

            {/* Step 2: Learning Goal */}
            {step === 2 && (
              <Animated.View entering={FadeInDown} className="py-8">
                <Text className="text-white text-3xl font-bold mb-2">
                  What are you learning?
                </Text>
                <Text className="text-slate-400 mb-8">
                  Tell us about your current focus
                </Text>

                <TextInput
                  value={learningGoal}
                  onChangeText={setLearningGoal}
                  placeholder="e.g., Machine learning fundamentals, Trading strategies..."
                  placeholderTextColor="#64748B"
                  multiline
                  numberOfLines={4}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-lg"
                  style={{ minHeight: 120, textAlignVertical: "top" }}
                />
              </Animated.View>
            )}

            {/* Step 3: Interests */}
            {step === 3 && (
              <Animated.View entering={FadeInDown} className="py-8">
                <Text className="text-white text-3xl font-bold mb-2">
                  Select your interests
                </Text>
                <Text className="text-slate-400 mb-8">
                  Choose topics for personalized problems
                </Text>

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
                        <Text
                          className={isSelected ? "text-indigo-400" : "text-white"}
                        >
                          {interest}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            )}
          </ScrollView>

          {/* Bottom Navigation */}
          <View className="px-6 pb-4">
            <View className="flex-row">
              {step > 1 && (
                <Pressable
                  onPress={handleBack}
                  className="flex-1 mr-2 bg-slate-800 rounded-xl py-4"
                >
                  <Text className="text-white text-center font-semibold">Back</Text>
                </Pressable>
              )}

              {step < 3 ? (
                <Pressable
                  onPress={handleNext}
                  disabled={
                    (step === 1 && !canProceedStep1) || (step === 2 && !canProceedStep2)
                  }
                  className={`flex-1 rounded-xl py-4 ${
                    (step === 1 && canProceedStep1) || (step === 2 && canProceedStep2)
                      ? "bg-indigo-600"
                      : "bg-slate-700"
                  }`}
                >
                  <Text className="text-white text-center font-semibold">Next</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleSubmit}
                  disabled={!canSubmit || isSubmitting}
                  className={`flex-1 rounded-xl py-4 ${
                    canSubmit && !isSubmitting ? "bg-indigo-600" : "bg-slate-700"
                  }`}
                >
                  <Text className="text-white text-center font-semibold">
                    {isSubmitting ? "Getting Started..." : "Get Started"}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}
