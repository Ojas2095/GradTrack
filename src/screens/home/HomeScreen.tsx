import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { useTheme } from '../../theme/ThemeContext';
import { loadData } from '../../services/storage';
import { Semester, calculateCGPA } from '../../utils/calculations';
import { getBadges, checkAndNotifyNewBadges, Badge } from '../../services/badgeService';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MainTabScreenProps } from '../../navigation/types';
import Animated, { FadeInDown, FadeInUp, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { ShareableCard } from '../../components/ShareableCard';
import { typography } from '../../theme/typography';
import ConfettiCannon from 'react-native-confetti-cannon';
import { getXp, getUserLevel, LevelThreshold } from '../../services/gamificationService';
import { getAuth } from 'firebase/auth';
import { trackAppOpen, checkAndPromptRating } from '../../services/ratingService';

interface Application { id: string; status: string; }

const getVibeCheck = (gpa: number) => {
    if (gpa === 0) return { title: "New Beginnings 🌟", text: "Time to lock in! Add your first semester grades.", icon: "rocket-outline" };
    if (gpa >= 9.0) return { title: "Academic Weapon 🔥", text: "Bro is literally Einstein. Keep cooking!", icon: "flame-outline" };
    if (gpa >= 8.0) return { title: "We Cooking 👨‍🍳", text: "Solid stuff. A little push and you're top tier.", icon: "restaurant-outline" };
    if (gpa >= 7.0) return { title: "Lock In Time 🎯", text: "Decent vibes, but we can do better. Focus up.", icon: "target-outline" };
    if (gpa >= 6.0) return { title: "Danger Zone ⚠️", text: "Time for a comeback arc. You got this.", icon: "warning-outline" };
    return { title: "Comeback Arc Starts Now 📈", text: "Don't stress, just execute. Hit the books.", icon: "trending-up-outline" };
};

export const HomeScreen = () => {
    const { colors, isPremium } = useTheme();
    const navigation = useNavigation<any>();
    const [cgpa, setCgpa] = useState<number>(0);
    const [activePlacements, setActivePlacements] = useState<number>(0);
    const [activeInternships, setActiveInternships] = useState<number>(0);
    const [badges, setBadges] = useState<Badge[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [showConfetti, setShowConfetti] = useState(false);

    // Gamification State
    const [levelInfo, setLevelInfo] = useState<{ levelInfo: LevelThreshold, nextLevelInfo: LevelThreshold | null, progressPercent: number } | null>(null);
    const [userName, setUserName] = useState<string>('');

    useEffect(() => {
        const user = getAuth().currentUser;
        if (user?.displayName) {
            setUserName(user.displayName.split(' ')[0]); // Use first name only
        }
        // Track app open for rating prompt
        trackAppOpen().then(() => checkAndPromptRating()).catch(() => { });
    }, []);

    const loadDashboardData = async () => {
        try {
            const semesters = await loadData<Semester[]>('@gradtrack_current_cgpa_semesters');
            if (semesters) {
                setCgpa(calculateCGPA(semesters));
            }

            const placements = await loadData<Application[]>('@gradtrack_placement_applications');
            if (placements) {
                setActivePlacements(placements.filter(p => !['Rejected'].includes(p.status)).length);
            }

            const internships = await loadData<Application[]>('@gradtrack_internships');
            if (internships) {
                setActiveInternships(internships.filter(i => !['Rejected'].includes(i.status)).length);
            }

            const earnedBadges = await getBadges();

            // Check if any *new* badges were unlocked compared to current state
            const newlyUnlocked = earnedBadges.filter(b => b.isUnlocked).length;
            const previouslyUnlocked = badges.filter(b => b.isUnlocked).length;

            if (newlyUnlocked > previouslyUnlocked && previouslyUnlocked !== 0) {
                // Only fire confetti if it's strictly an increase AFTER initial load
                setShowConfetti(true);
                setTimeout(() => setShowConfetti(false), 4000);
            } else if (newlyUnlocked > 0 && previouslyUnlocked === 0 && !refreshing) {
                // Fire on initial load if they already have badges (adds delight to opening app)
                setShowConfetti(true);
                setTimeout(() => setShowConfetti(false), 4000);
            }

            setBadges(earnedBadges);

            // 🔔 Check for newly unlocked badges and fire push notifications
            checkAndNotifyNewBadges().catch(() => { });

            // XP & Leveling
            const xp = await getXp();
            setLevelInfo(getUserLevel(xp));

        } catch (e) {
            console.error(e);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadDashboardData();
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadDashboardData();
        setRefreshing(false);
    };

    const vibe = getVibeCheck(cgpa);

    return (
        <ScreenWrapper>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                showsVerticalScrollIndicator={false}
            >
                <Animated.View entering={FadeInDown.duration(400).springify()} style={styles.header}>
                    <Text style={[styles.greeting, { color: colors.textSecondary }]}>Welcome back,</Text>
                    <Text style={[styles.title, { color: colors.text }]}>{userName ? `${userName} 👋` : 'Future Engineer 🚀'}</Text>
                </Animated.View>

                <Animated.View entering={FadeInUp.duration(500).delay(100).springify()}>
                    <Card style={[styles.cgpaCard, { backgroundColor: colors.primary }]}>
                        <View style={styles.cgpaHeader}>
                            <Text style={styles.cgpaCardTitle}>Current CGPA</Text>
                            {isPremium && <Ionicons name="star" size={20} color="#FBBF24" />}
                        </View>
                        <Text style={styles.cgpaValue}>{cgpa.toFixed(2)}</Text>
                        <Text style={styles.cgpaSubtitle}>Keep pushing! 📈</Text>

                        {/* Gamification Level Bar */}
                        {levelInfo && (
                            <View style={styles.levelContainer}>
                                <View style={styles.levelHeader}>
                                    <Text style={styles.levelTitle}>Lvl {levelInfo.levelInfo.level}: {levelInfo.levelInfo.title}</Text>
                                    <Text style={styles.levelPercent}>{Math.floor(levelInfo.progressPercent)}%</Text>
                                </View>
                                <View style={styles.progressBarBg}>
                                    <Animated.View style={[styles.progressBarFill, { width: `${levelInfo.progressPercent}%` }]} />
                                </View>
                                {levelInfo.nextLevelInfo && (
                                    <Text style={styles.nextLevelText}>Next: {levelInfo.nextLevelInfo.title}</Text>
                                )}
                            </View>
                        )}
                    </Card>
                </Animated.View>

                {/* Vibe Check AI Card (GenZ Feature) */}
                <Animated.View entering={FadeInUp.duration(500).delay(200).springify()}>
                    <ShareableCard>
                        <Card intensity={60} style={[styles.vibeCard, { borderColor: colors.primary + '40' }]}>
                            <View style={[styles.vibeIconBox, { backgroundColor: colors.primary + '20' }]}>
                                <Ionicons name={vibe.icon as any} size={24} color={colors.primary} />
                            </View>
                            <View style={styles.vibeTextContainer}>
                                <Text style={[styles.vibeTitle, { color: colors.text }]}>{vibe.title}</Text>
                                <Text style={[styles.vibeDesc, { color: colors.textSecondary }]}>{vibe.text}</Text>
                            </View>
                        </Card>
                    </ShareableCard>
                </Animated.View>

                <Animated.View entering={FadeInUp.duration(500).delay(300).springify()}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Access Trackers</Text>

                    <View style={styles.quickAccessGrid}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'Placements' })}>
                            <Card style={[styles.statCard, { marginRight: 8, marginBottom: 16 }]}>
                                <View style={[styles.iconBox, { backgroundColor: colors.primary + '20' }]}>
                                    <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
                                </View>
                                <Text style={[styles.statValue, { color: colors.text }]}>{activePlacements}</Text>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Placements</Text>
                            </Card>
                        </TouchableOpacity>

                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'Internships' })}>
                            <Card style={[styles.statCard, { marginLeft: 8, marginBottom: 16 }]}>
                                <View style={[styles.iconBox, { backgroundColor: '#8B5CF620' }]}>
                                    <Ionicons name="document-text-outline" size={24} color="#8B5CF6" />
                                </View>
                                <Text style={[styles.statValue, { color: colors.text }]}>{activeInternships}</Text>
                                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Internships</Text>
                            </Card>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.quickAccessGrid}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'Attendance' })}>
                            <Card style={[styles.statCard, { marginRight: 8, paddingVertical: 16, alignItems: 'center' }]}>
                                <Ionicons name="calendar-outline" size={28} color={colors.primary} style={{ marginBottom: 8 }} />
                                <Text style={[styles.statLabel, { color: colors.text }]}>Attendance</Text>
                            </Card>
                        </TouchableOpacity>

                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'DSAPrep' })}>
                            <Card style={[styles.statCard, { marginLeft: 8, paddingVertical: 16, alignItems: 'center' }]}>
                                <Ionicons name="code-slash-outline" size={28} color={colors.success} style={{ marginBottom: 8 }} />
                                <Text style={[styles.statLabel, { color: colors.text }]}>DSA Masterlist</Text>
                            </Card>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.quickAccessGrid}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'InterviewPrep' })}>
                            <Card style={[styles.statCard, { marginTop: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: colors.card }]}>
                                <Ionicons name="mic-outline" size={28} color="#8B5CF6" style={{ marginBottom: 8 }} />
                                <Text style={[styles.statLabel, { color: colors.text }]}>Interview Scripts</Text>
                            </Card>
                        </TouchableOpacity>

                        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('Trackers', { screen: 'Projects' })}>
                            <Card style={[styles.statCard, { marginTop: 16, marginLeft: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: colors.card }]}>
                                <Ionicons name="folder-open-outline" size={28} color={colors.primary} style={{ marginBottom: 8 }} />
                                <Text style={[styles.statLabel, { color: colors.text }]}>Portfolio Projects</Text>
                            </Card>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* Badges Section */}
                <Animated.View entering={FadeInUp.duration(500).delay(350).springify()}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 8 }]}>Your Trophies 🏆</Text>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badgesScroll}>
                        {badges.map(badge => {
                            if (!badge.isUnlocked) return null;
                            return (
                                <View key={badge.id} style={[styles.badgeContainer, { backgroundColor: badge.color + '15', borderColor: badge.color + '30' }]}>
                                    <View style={[styles.badgeIconBox, { backgroundColor: badge.color + '20' }]}>
                                        <Ionicons name={badge.icon as any} size={24} color={badge.color} />
                                    </View>
                                    <Text style={[styles.badgeTitle, { color: colors.text }]} numberOfLines={1}>{badge.title}</Text>
                                    <Text style={[styles.badgeDesc, { color: colors.textSecondary }]} numberOfLines={2}>{badge.description}</Text>
                                </View>
                            );
                        })}
                        {badges.filter(b => b.isUnlocked).length === 0 && (
                            <Text style={[styles.noBadgesText, { color: colors.textSecondary }]}>Add data to start earning badges!</Text>
                        )}
                    </ScrollView>
                </Animated.View>

                {!isPremium && (
                    <Animated.View entering={FadeInUp.duration(500).delay(400).springify()} style={{ marginTop: 24 }}>
                        <Card style={styles.promoCard}>
                            <Ionicons name="diamond-outline" size={32} color={colors.warning} />
                            <View style={styles.promoText}>
                                <Text style={[styles.promoTitle, { color: colors.text }]}>Unlock Premium</Text>
                                <Text style={[styles.promoDesc, { color: colors.textSecondary }]}>Get Dark Mode, Export PDF, and Target CGPA Planner!</Text>
                            </View>
                        </Card>
                    </Animated.View>
                )}
            </ScrollView>

            {showConfetti && (
                <ConfettiCannon
                    count={120}
                    origin={{ x: -10, y: 0 }}
                    fadeOut={true}
                    fallSpeed={2500}
                    explosionSpeed={350}
                />
            )}
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        paddingVertical: 20,
        paddingBottom: 40,
    },
    header: {
        marginBottom: 24,
    },
    greeting: {
        fontSize: 16,
        marginBottom: 4,
    },
    title: {
        fontSize: 28,
        fontFamily: typography.fontFamily.bold,
    },
    cgpaCard: {
        padding: 24,
        borderRadius: 24, // Slightly larger radius for the main hero card
        marginBottom: 20,
        shadowColor: '#4F46E5', // Colored shadow for primary card
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
        borderWidth: 0,
    },
    cgpaHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cgpaCardTitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16,
        fontWeight: '600',
    },
    cgpaValue: {
        color: '#FFFFFF',
        fontSize: 48,
        fontFamily: typography.fontFamily.bold,
        marginVertical: 8,
    },
    cgpaSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
    },
    // Level Bar Styles
    levelContainer: {
        marginTop: 20,
        backgroundColor: 'rgba(0,0,0,0.15)',
        borderRadius: 12,
        padding: 12,
    },
    levelHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    levelTitle: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: typography.fontFamily.bold,
    },
    levelPercent: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: typography.fontFamily.bold,
    },
    progressBarBg: {
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 4,
    },
    nextLevelText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 10,
        marginTop: 6,
        textAlign: 'right',
    },
    vibeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        marginBottom: 32,
    },
    vibeIconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    vibeTextContainer: {
        flex: 1,
        marginLeft: 16,
    },
    vibeTitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    vibeDesc: {
        fontSize: 14,
        lineHeight: 20,
    },
    sectionTitle: {
        fontSize: 20,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 16,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    badgesScroll: {
        paddingBottom: 24,
        paddingRight: 16,
    },
    badgeContainer: {
        width: 140,
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        marginRight: 12,
        alignItems: 'center',
    },
    badgeIconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    badgeTitle: {
        fontSize: 14,
        fontFamily: typography.fontFamily.bold,
        textAlign: 'center',
        marginBottom: 4,
    },
    badgeDesc: {
        fontSize: 10,
        textAlign: 'center',
        lineHeight: 14,
    },
    noBadgesText: {
        fontSize: 14,
        fontStyle: 'italic',
        marginTop: 8,
    },
    quickAccessGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statCard: {
        padding: 20,
        alignItems: 'flex-start',
    },
    iconBox: {
        padding: 12,
        borderRadius: 16,
        marginBottom: 16,
    },
    statValue: {
        fontSize: 32,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 14,
        fontFamily: typography.fontFamily.medium,
    },
    promoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        backgroundColor: 'rgba(251, 191, 36, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(251, 191, 36, 0.3)',
    },
    promoText: {
        flex: 1,
        marginLeft: 16,
    },
    promoTitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    promoDesc: {
        fontSize: 14,
        lineHeight: 20,
    },
});
