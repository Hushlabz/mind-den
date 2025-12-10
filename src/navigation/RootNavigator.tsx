import { StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { Home, History, BarChart3, User } from "lucide-react-native";

import type { BottomTabParamList, RootStackParamList } from "@/navigation/types";
import HomeScreen from "@/screens/HomeScreen";
import HistoryScreen from "@/screens/HistoryScreen";
import StatsScreen from "@/screens/StatsScreen";
import ProfileScreen from "@/screens/ProfileScreen";
import OnboardingScreen from "@/screens/OnboardingScreen";
import ProblemScreen from "@/screens/ProblemScreen";
import ProblemDetailScreen from "@/screens/ProblemDetailScreen";
import EditProfileScreen from "@/screens/EditProfileScreen";
import LoginModalScreen from "@/screens/LoginModalScreen";

const RootStack = createNativeStackNavigator<RootStackParamList>();
const RootNavigator = () => {
  return (
    <RootStack.Navigator>
      <RootStack.Screen
        name="Tabs"
        component={BottomTabNavigator}
        options={{ headerShown: false }}
      />
      <RootStack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <RootStack.Screen
        name="Problem"
        component={ProblemScreen}
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: "slide_from_bottom",
        }}
      />
      <RootStack.Screen
        name="ProblemDetail"
        component={ProblemDetailScreen}
        options={{
          title: "Problem Details",
          headerStyle: { backgroundColor: "#0F172A" },
          headerTintColor: "#fff",
        }}
      />
      <RootStack.Screen
        name="EditProfile"
        component={EditProfileScreen}
        options={{
          title: "Edit Profile",
          headerStyle: { backgroundColor: "#0F172A" },
          headerTintColor: "#fff",
        }}
      />
      <RootStack.Screen
        name="LoginModalScreen"
        component={LoginModalScreen}
        options={{ presentation: "modal", title: "Login" }}
      />
    </RootStack.Navigator>
  );
};

const BottomTab = createBottomTabNavigator<BottomTabParamList>();
const BottomTabNavigator = () => {
  return (
    <BottomTab.Navigator
      initialRouteName="HomeTab"
      screenOptions={{
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "rgba(15, 23, 42, 0.95)",
          borderTopColor: "rgba(99, 102, 241, 0.2)",
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: "#6366F1",
        tabBarInactiveTintColor: "#64748B",
        tabBarBackground: () => (
          <BlurView tint="dark" intensity={80} style={StyleSheet.absoluteFill} />
        ),
        headerStyle: { backgroundColor: "#0F172A" },
        headerTintColor: "#fff",
      }}
      screenListeners={() => ({
        tabPress: () => {
          Haptics.selectionAsync();
        },
      })}
    >
      <BottomTab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: "Home",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="HistoryTab"
        component={HistoryScreen}
        options={{
          title: "History",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <History size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="StatsTab"
        component={StatsScreen}
        options={{
          title: "Stats",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
        }}
      />
      <BottomTab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: "Profile",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </BottomTab.Navigator>
  );
};

export default RootNavigator;
