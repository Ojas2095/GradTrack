import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, LayoutAnimation, UIManager, Platform } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { useTheme } from '../../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { typography } from '../../theme/typography';
import LottieView from 'lottie-react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Initial Data Structure
const INITIAL_DSA_TOPICS = [
    {
        id: '1', title: 'Arrays & Hashing',
        problems: [
            { id: '1a', title: 'Two Sum', isDone: false },
            { id: '1b', title: 'Valid Anagram', isDone: false },
            { id: '1c', title: 'Contains Duplicate', isDone: false },
            { id: '1d', title: 'Group Anagrams', isDone: false },
        ]
    },
    {
        id: '2', title: 'Two Pointers',
        problems: [
            { id: '2a', title: 'Valid Palindrome', isDone: false },
            { id: '2b', title: '3Sum', isDone: false },
            { id: '2c', title: 'Container With Most Water', isDone: false },
        ]
    },
    {
        id: '3', title: 'Sliding Window',
        problems: [
            { id: '3a', title: 'Best Time to Buy & Sell Stock', isDone: false },
            { id: '3b', title: 'Longest Substring Without Repeating Characters', isDone: false },
        ]
    },
    {
        id: '4', title: 'Stack',
        problems: [
            { id: '4a', title: 'Valid Parentheses', isDone: false },
            { id: '4b', title: 'Min Stack', isDone: false },
        ]
    },
];

type Problem = { id: string, title: string, isDone: boolean };
type Topic = { id: string, title: string, problems: Problem[] };

const STORAGE_KEY = '@gradtrack_dsa_prep';

export const DSAPrepScreen = () => {
    const { colors } = useTheme();
    const [topics, setTopics] = useState<Topic[]>(INITIAL_DSA_TOPICS);
    const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

    useEffect(() => {
        loadSavedData();
    }, []);

    useEffect(() => {
        saveData(STORAGE_KEY, topics);
    }, [topics]);

    const loadSavedData = async () => {
        const saved = await loadData<Topic[]>(STORAGE_KEY);
        if (saved && saved.length > 0) {
            setTopics(saved);
        }
    };

    const toggleAccordion = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedTopic(expandedTopic === id ? null : id);
    };

    const toggleProblemStatus = (topicId: string, problemId: string) => {
        setTopics(topics.map(topic => {
            if (topic.id === topicId) {
                return {
                    ...topic,
                    problems: topic.problems.map(prob =>
                        prob.id === problemId ? { ...prob, isDone: !prob.isDone } : prob
                    )
                };
            }
            return topic;
        }));
    };

    const renderTopic = ({ item, index }: { item: Topic, index: number }) => {
        const isExpanded = expandedTopic === item.id;
        const totalProblems = item.problems.length;
        const completedProblems = item.problems.filter(p => p.isDone).length;
        const progress = totalProblems === 0 ? 0 : (completedProblems / totalProblems) * 100;
        const isFullyCompleted = progress === 100;

        return (
            <Animated.View entering={FadeInUp.delay(index * 100).springify()} layout={Layout.springify()}>
                <Card style={[styles.card, isExpanded && { borderColor: colors.primary, borderWidth: 1 }]}>
                    <TouchableOpacity onPress={() => toggleAccordion(item.id)} style={styles.topicHeader} activeOpacity={0.7}>
                        <View style={styles.topicHeaderLeft}>
                            <Ionicons
                                name={isFullyCompleted ? "checkmark-circle" : "folder-outline"}
                                size={24}
                                color={isFullyCompleted ? colors.success : colors.primary}
                            />
                            <View style={styles.topicTitleContainer}>
                                <Text style={[styles.topicTitle, { color: colors.text }]}>{item.title}</Text>
                                <Text style={[styles.topicProgress, { color: colors.textSecondary }]}>
                                    {completedProblems} / {totalProblems} Completed
                                </Text>
                            </View>
                        </View>
                        <Ionicons
                            name={isExpanded ? "chevron-up" : "chevron-down"}
                            size={20}
                            color={colors.textSecondary}
                        />
                    </TouchableOpacity>

                    {/* Progress Bar */}
                    <View style={[styles.progressBarBg, { backgroundColor: colors.border }]}>
                        <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: isFullyCompleted ? colors.success : colors.primary }]} />
                    </View>

                    {/* Expandable Content */}
                    {isExpanded && (
                        <View style={styles.problemList}>
                            {item.problems.map((problem) => (
                                <TouchableOpacity
                                    key={problem.id}
                                    style={styles.problemRow}
                                    onPress={() => toggleProblemStatus(item.id, problem.id)}
                                    activeOpacity={0.6}
                                >
                                    <View style={[
                                        styles.checkbox,
                                        {
                                            borderColor: problem.isDone ? colors.success : colors.border,
                                            backgroundColor: problem.isDone ? colors.success : 'transparent'
                                        }
                                    ]}>
                                        {problem.isDone && <Ionicons name="checkmark" size={14} color="#fff" />}
                                    </View>
                                    <Text style={[
                                        styles.problemTitle,
                                        { color: problem.isDone ? colors.textSecondary : colors.text },
                                        problem.isDone && { textDecorationLine: 'line-through' }
                                    ]}>
                                        {problem.title}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </Card>
            </Animated.View>
        );
    };

    const overallTotal = topics.reduce((acc, topic) => acc + topic.problems.length, 0);
    const overallCompleted = topics.reduce((acc, topic) => acc + topic.problems.filter(p => p.isDone).length, 0);
    const overallProgress = overallTotal === 0 ? 0 : (overallCompleted / overallTotal) * 100;

    return (
        <ScreenWrapper>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>DSA Masterlist</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Grind it out. Get the offer. 💼</Text>
            </View>

            <View style={styles.globalProgressContainer}>
                <View style={styles.globalProgressHeader}>
                    <Text style={[styles.globalProgressLabel, { color: colors.textSecondary }]}>Overall Progress</Text>
                    <Text style={[styles.globalProgressValue, { color: colors.primary }]}>{overallProgress.toFixed(0)}%</Text>
                </View>
                <View style={[styles.globalProgressBarBg, { backgroundColor: colors.border }]}>
                    <View style={[styles.globalProgressBarFill, { width: `${overallProgress}%`, backgroundColor: colors.primary }]} />
                </View>
            </View>

            <FlatList
                data={topics}
                keyExtractor={(item) => item.id}
                renderItem={renderTopic}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <LottieView
                            source={require('./empty1.json')}
                            autoPlay
                            loop
                            style={{ width: 150, height: 150 }}
                        />
                        <Text style={[styles.emptyTextTitle, { color: colors.text }]}>No topics found.</Text>
                        <Text style={[styles.emptyTextSub, { color: colors.textSecondary }]}>Add topics and problems to start grinding.</Text>
                    </View>
                }
            />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 8,
    },
    title: {
        fontSize: 28,
        fontFamily: typography.fontFamily.bold,
    },
    subtitle: {
        fontSize: 16,
        marginTop: 4,
    },
    globalProgressContainer: {
        paddingHorizontal: 16,
        marginBottom: 8,
        marginTop: 8,
    },
    globalProgressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    globalProgressLabel: {
        fontSize: 14,
        fontFamily: typography.fontFamily.medium,
    },
    globalProgressValue: {
        fontSize: 14,
        fontFamily: typography.fontFamily.bold,
    },
    globalProgressBarBg: {
        height: 8,
        borderRadius: 4,
        width: '100%',
    },
    globalProgressBarFill: {
        height: 8,
        borderRadius: 4,
    },
    listContent: {
        padding: 16,
        paddingBottom: 40,
    },
    card: {
        padding: 16,
        marginBottom: 12,
        overflow: 'hidden',
    },
    topicHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    topicHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    topicTitleContainer: {
        marginLeft: 12,
        flex: 1,
    },
    topicTitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
    },
    topicProgress: {
        fontSize: 12,
        marginTop: 2,
    },
    progressBarBg: {
        height: 4,
        borderRadius: 2,
        width: '100%',
        marginTop: 12,
    },
    progressBarFill: {
        height: 4,
        borderRadius: 2,
    },
    problemList: {
        marginTop: 16,
    },
    problemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(150,150,150,0.1)',
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 6,
        borderWidth: 1.5,
        marginRight: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    problemTitle: {
        fontSize: 14,
        flex: 1,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80,
    },
    emptyTextTitle: {
        marginTop: 24,
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
        textAlign: 'center',
    },
    emptyTextSub: {
        marginTop: 8,
        fontSize: 14,
        fontFamily: typography.fontFamily.regular,
        textAlign: 'center',
        paddingHorizontal: 20,
        lineHeight: 20,
    },
    modalOverlay: {},
});
