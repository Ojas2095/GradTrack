import React, { useState, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

// Placeholder imports (We'll build these fully later)
import { HomeScreen } from '../screens/home/HomeScreen';
import { AnalyticsScreen } from '../screens/analytics/AnalyticsScreen';
import { SGPAScreen } from '../screens/calculators/SGPAScreen';
import { CGPAScreen } from '../screens/calculators/CGPAScreen';
import { PlacementScreen } from '../screens/trackers/PlacementScreen';
import { InternshipScreen } from '../screens/trackers/InternshipScreen';
import { ProjectTrackerScreen } from '../screens/trackers/ProjectTrackerScreen';
import { AttendanceScreen } from '../screens/trackers/AttendanceScreen';
import { DSAPrepScreen } from '../screens/trackers/DSAPrepScreen';
import { InterviewPrepScreen } from '../screens/trackers/InterviewPrepScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';

// Auth Screens
import { LandingScreen } from '../screens/auth/LandingScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { SignUpScreen } from '../screens/auth/SignUpScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';

import {
    MainTabParamList,
    CalculatorsTabParamList,
    TrackersTabParamList
} from './types';

// Extend types locally for Auth
export type RootStackParamList = {
    Onboarding: undefined;
    Landing: undefined;
    Login: undefined;
    SignUp: undefined;
    MainApp: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const CalculatorStack = createNativeStackNavigator<CalculatorsTabParamList>();
const TrackerStack = createNativeStackNavigator<TrackersTabParamList>();
const RootStack = createNativeStackNavigator<RootStackParamList>();

// Nested Stacks
const CalculatorNavigator = () => {
    const { colors } = useTheme();
    return (
        <CalculatorStack.Navigator screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerShadowVisible: false,
        }}>
            <CalculatorStack.Screen name="SgpaList" component={SGPAScreen} options={{ title: 'SGPA Calculator' }} />
            <CalculatorStack.Screen name="CgpaList" component={CGPAScreen} options={{ title: 'CGPA Calculator' }} />
        </CalculatorStack.Navigator>
    )
}

const TrackerNavigator = () => {
    const { colors } = useTheme();
    return (
        <TrackerStack.Navigator screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerShadowVisible: false,
        }}>
            <TrackerStack.Screen name="Attendance" component={AttendanceScreen} options={{ title: 'Attendance' }} />
            <TrackerStack.Screen name="DSAPrep" component={DSAPrepScreen} options={{ title: 'DSA Prep' }} />
            <TrackerStack.Screen name="Placements" component={PlacementScreen} options={{ title: 'Placements' }} />
            <TrackerStack.Screen name="Internships" component={InternshipScreen} options={{ title: 'Internships' }} />
            <TrackerStack.Screen name="Projects" component={ProjectTrackerScreen} options={{ title: 'Portfolio Projects' }} />
            <TrackerStack.Screen name="InterviewPrep" component={InterviewPrepScreen} options={{ title: 'Interview Prep' }} />
        </TrackerStack.Navigator>
    )
}

export const AppNavigator = () => {
    const { colors, theme } = useTheme();
    const [user, setUser] = useState<User | null>(null);
    const [initializing, setInitializing] = useState(true);

    const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setUser(user);
            // Check if new user needs onboarding
            const done = await AsyncStorage.getItem('@gradtrack_onboarding_complete');
            setOnboardingDone(done === 'true');
            setInitializing(false);
        });
        return unsubscribe;
    }, []);

    if (initializing || onboardingDone === null) return null;

    // Routing logic:
    // 1. Logged in + onboarding not done → Onboarding (then auto-routes to MainApp)
    // 2. Logged in + onboarding done     → MainApp (bottom tabs)
    // 3. Not logged in                   → Auth flow (Landing / Login / SignUp)
    return (
        <NavigationContainer>
            {user ? (
                !onboardingDone ? (
                    // Authenticated new user — show onboarding first
                    <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
                        <RootStack.Screen name="Onboarding">
                            {() => <OnboardingScreen onComplete={() => setOnboardingDone(true)} />}
                        </RootStack.Screen>
                    </RootStack.Navigator>
                ) : (
                    // Authenticated returning user — go straight to app
                    <Tab.Navigator
                        screenOptions={({ route }) => ({
                            headerShown: false,
                            tabBarIcon: ({ focused, color, size }) => {
                                let iconName: keyof typeof Ionicons.glyphMap = 'home';

                                if (route.name === 'Home') {
                                    iconName = focused ? 'home' : 'home-outline';
                                } else if (route.name === 'Analytics') {
                                    iconName = focused ? 'bar-chart' : 'bar-chart-outline';
                                } else if (route.name === 'Calculators') {
                                    iconName = focused ? 'calculator' : 'calculator-outline';
                                } else if (route.name === 'Trackers') {
                                    iconName = focused ? 'briefcase' : 'briefcase-outline';
                                } else if (route.name === 'Settings') {
                                    iconName = focused ? 'settings' : 'settings-outline';
                                }

                                return <Ionicons name={iconName as any} size={size} color={color} />;
                            },
                            tabBarActiveTintColor: colors.primary,
                            tabBarInactiveTintColor: colors.textSecondary,
                            tabBarStyle: {
                                backgroundColor: colors.card,
                                borderTopColor: colors.border,
                            },
                        })}
                    >
                        <Tab.Screen name="Home" component={HomeScreen} />
                        <Tab.Screen name="Analytics" component={AnalyticsScreen} />
                        <Tab.Screen name="Calculators" component={CalculatorNavigator} />
                        <Tab.Screen name="Trackers" component={TrackerNavigator} />
                        <Tab.Screen name="Settings" component={SettingsScreen} />
                    </Tab.Navigator>
                )
            ) : (
                // Not logged in — show auth flow
                <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
                    <RootStack.Screen name="Landing" component={LandingScreen} />
                    <RootStack.Screen name="Login" component={LoginScreen} />
                    <RootStack.Screen name="SignUp" component={SignUpScreen} />
                </RootStack.Navigator>
            )}
        </NavigationContainer>
    );
};
