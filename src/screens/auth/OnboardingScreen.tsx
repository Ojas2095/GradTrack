import React, { useState, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    Dimensions, Platform, Alert
} from 'react-native';
import Animated, {
    FadeInRight, FadeOutLeft, SlideInRight, useSharedValue,
    useAnimatedStyle, withTiming
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../theme/ThemeContext';
import { typography } from '../../theme/typography';
import { requestNotificationPermissions, setupDefaultReminders } from '../../services/notifications/notificationService';
import { Button } from '../../components/Button';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const ONBOARDING_KEY = '@gradtrack_onboarding_complete';

type YearOfStudy = '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Graduate';
type PrimaryGoal = 'Placements' | 'Internships' | 'CGPA' | 'DSA';

const YEAR_OPTIONS: YearOfStudy[] = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];
const GOAL_OPTIONS: { label: string; value: PrimaryGoal; icon: string; desc: string }[] = [
    { label: 'Placements', value: 'Placements', icon: 'briefcase', desc: 'Get a full-time job offer' },
    { label: 'Internships', value: 'Internships', icon: 'laptop-outline', desc: 'Land an internship' },
    { label: 'CGPA', value: 'CGPA', icon: 'school-outline', desc: 'Improve my academic score' },
    { label: 'DSA Prep', value: 'DSA', icon: 'code-slash-outline', desc: 'Crack coding interviews' },
];

interface OnboardingScreenProps {
    onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
    const { colors } = useTheme();
    const [step, setStep] = useState(0);
    const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy | null>(null);
    const [primaryGoal, setPrimaryGoal] = useState<PrimaryGoal | null>(null);
    const [notifEnabled, setNotifEnabled] = useState(true);
    const [loading, setLoading] = useState(false);

    const goNext = () => {
        if (step === 0 && !yearOfStudy) {
            Alert.alert('Select Your Year', 'Tell us which year you are in so we can personalize your experience.');
            return;
        }
        if (step === 1 && !primaryGoal) {
            Alert.alert('Pick a Goal', 'Choose what matters most to you right now.');
            return;
        }
        setStep(prev => prev + 1);
    };

    const handleFinish = async () => {
        setLoading(true);
        try {
            // Save onboarding preferences
            await AsyncStorage.multiSet([
                [ONBOARDING_KEY, 'true'],
                ['@gradtrack_year_of_study', yearOfStudy || ''],
                ['@gradtrack_primary_goal', primaryGoal || ''],
            ]);

            // Setup notifications if user opted in
            if (notifEnabled) {
                await setupDefaultReminders();
            }

            onComplete();
        } catch (e) {
            console.error('Onboarding save error:', e);
            onComplete(); // Still proceed even on error
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[colors.gradientStart, colors.background, colors.gradientEnd]}
                style={StyleSheet.absoluteFillObject}
            />

            {/* Progress Dots */}
            <View style={styles.dotsContainer}>
                {[0, 1, 2].map(i => (
                    <View
                        key={i}
                        style={[
                            styles.dot,
                            {
                                backgroundColor: i === step ? colors.primary : colors.border,
                                width: i === step ? 24 : 8,
                            }
                        ]}
                    />
                ))}
            </View>

            {/* Step Content */}
            {step === 0 && (
                <Animated.View entering={SlideInRight.springify()} style={styles.stepContainer}>
                    <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
                        <Ionicons name="school-outline" size={40} color={colors.primary} />
                    </View>
                    <Text style={[styles.stepTitle, { color: colors.text }]}>What year are you?</Text>
                    <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                        We'll tailor your dashboard to what matters most at your stage.
                    </Text>

                    <View style={styles.optionGrid}>
                        {YEAR_OPTIONS.map(year => (
                            <TouchableOpacity
                                key={year}
                                style={[
                                    styles.chip,
                                    {
                                        borderColor: yearOfStudy === year ? colors.primary : colors.border,
                                        backgroundColor: yearOfStudy === year ? colors.primary + '15' : colors.card,
                                    }
                                ]}
                                onPress={() => setYearOfStudy(year)}
                                activeOpacity={0.7}
                            >
                                {yearOfStudy === year && (
                                    <Ionicons name="checkmark-circle" size={16} color={colors.primary} style={{ marginRight: 6 }} />
                                )}
                                <Text style={[styles.chipText, { color: yearOfStudy === year ? colors.primary : colors.text }]}>
                                    {year}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>
            )}

            {step === 1 && (
                <Animated.View entering={SlideInRight.springify()} style={styles.stepContainer}>
                    <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
                        <Ionicons name="rocket-outline" size={40} color={colors.primary} />
                    </View>
                    <Text style={[styles.stepTitle, { color: colors.text }]}>What's your #1 goal?</Text>
                    <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                        We'll highlight the most relevant trackers on your home screen.
                    </Text>

                    <View style={styles.goalGrid}>
                        {GOAL_OPTIONS.map(goal => (
                            <TouchableOpacity
                                key={goal.value}
                                style={[
                                    styles.goalCard,
                                    {
                                        borderColor: primaryGoal === goal.value ? colors.primary : colors.border,
                                        backgroundColor: primaryGoal === goal.value ? colors.primary + '10' : colors.card,
                                    }
                                ]}
                                onPress={() => setPrimaryGoal(goal.value)}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name={goal.icon as any}
                                    size={28}
                                    color={primaryGoal === goal.value ? colors.primary : colors.textSecondary}
                                />
                                <Text style={[styles.goalLabel, { color: primaryGoal === goal.value ? colors.primary : colors.text }]}>
                                    {goal.label}
                                </Text>
                                <Text style={[styles.goalDesc, { color: colors.textSecondary }]}>
                                    {goal.desc}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Animated.View>
            )}

            {step === 2 && (
                <Animated.View entering={SlideInRight.springify()} style={styles.stepContainer}>
                    <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
                        <Ionicons name="notifications-outline" size={40} color={colors.primary} />
                    </View>
                    <Text style={[styles.stepTitle, { color: colors.text }]}>Stay on top of everything</Text>
                    <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                        Enable smart daily reminders for attendance, DSA practice, and placement updates.
                    </Text>

                    <TouchableOpacity
                        style={[
                            styles.notifToggle,
                            {
                                backgroundColor: notifEnabled ? colors.primary + '15' : colors.card,
                                borderColor: notifEnabled ? colors.primary : colors.border,
                            }
                        ]}
                        onPress={() => setNotifEnabled(!notifEnabled)}
                        activeOpacity={0.8}
                    >
                        <Ionicons
                            name={notifEnabled ? 'notifications' : 'notifications-off-outline'}
                            size={32}
                            color={notifEnabled ? colors.primary : colors.textSecondary}
                        />
                        <View style={{ flex: 1, marginLeft: 16 }}>
                            <Text style={[styles.notifTitle, { color: colors.text }]}>
                                {notifEnabled ? 'Smart Reminders ON' : 'No Reminders'}
                            </Text>
                            <Text style={[styles.notifDesc, { color: colors.textSecondary }]}>
                                {notifEnabled
                                    ? 'You\'ll get daily nudges for attendance & DSA'
                                    : 'You can enable this later in Settings'}
                            </Text>
                        </View>
                        <View style={[
                            styles.toggleIndicator,
                            { backgroundColor: notifEnabled ? colors.primary : colors.border }
                        ]}>
                            <Ionicons name="checkmark" size={16} color="#fff" />
                        </View>
                    </TouchableOpacity>

                    <View style={[styles.readyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                        <Text style={[styles.readyTitle, { color: colors.text }]}>You're all set! 🚀</Text>
                        <Text style={[styles.readyDesc, { color: colors.textSecondary }]}>
                            Your personalized GradTrack dashboard is ready.{'\n'}
                            Let's get you placed at your dream company.
                        </Text>
                    </View>
                </Animated.View>
            )}

            {/* Bottom Actions */}
            <View style={styles.bottomBar}>
                {step < 2 ? (
                    <Button
                        title="Continue →"
                        onPress={goNext}
                        size="large"
                        style={{ flex: 1 }}
                    />
                ) : (
                    <Button
                        title="Launch GradTrack 🎉"
                        onPress={handleFinish}
                        size="large"
                        pulse
                        style={{ flex: 1 }}
                        loading={loading}
                    />
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    dotsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: Platform.OS === 'android' ? 60 : 70,
        gap: 6,
    },
    dot: {
        height: 8,
        borderRadius: 4,
    },
    stepContainer: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 40,
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    stepTitle: {
        fontSize: 32,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 12,
        lineHeight: 38,
    },
    stepSubtitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.regular,
        lineHeight: 24,
        marginBottom: 32,
    },
    optionGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 100,
        borderWidth: 1.5,
    },
    chipText: {
        fontSize: 15,
        fontFamily: typography.fontFamily.semiBold,
    },
    goalGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    goalCard: {
        width: (width - 60) / 2,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 110,
    },
    goalLabel: {
        fontSize: 15,
        fontFamily: typography.fontFamily.bold,
        marginTop: 8,
        marginBottom: 4,
    },
    goalDesc: {
        fontSize: 12,
        fontFamily: typography.fontFamily.regular,
        textAlign: 'center',
    },
    notifToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1.5,
        marginBottom: 24,
    },
    notifTitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    notifDesc: {
        fontSize: 13,
        fontFamily: typography.fontFamily.regular,
        lineHeight: 18,
    },
    toggleIndicator: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    readyCard: {
        padding: 24,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
    },
    readyTitle: {
        fontSize: 22,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 8,
    },
    readyDesc: {
        fontSize: 15,
        fontFamily: typography.fontFamily.regular,
        textAlign: 'center',
        lineHeight: 22,
    },
    bottomBar: {
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        flexDirection: 'row',
    },
});
