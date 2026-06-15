import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useTheme } from '../../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import Animated, { FadeInUp, Layout, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { typography } from '../../theme/typography';
import { addXp } from '../../services/gamificationService';

interface InterviewQuestion {
    id: string;
    question: string;
    category: 'HR' | 'Technical' | 'Behavioral';
    savedAnswer?: string;
}

const DEFAULT_QUESTIONS: InterviewQuestion[] = [
    { id: '1', question: 'Tell me about yourself and your background.', category: 'HR' },
    { id: '2', question: 'What is your biggest weakness and how do you manage it?', category: 'Behavioral' },
    { id: '3', question: 'Where do you see yourself in 5 years?', category: 'HR' },
    { id: '4', question: 'Describe a time you had a conflict with a team member.', category: 'Behavioral' },
    { id: '5', question: 'Why should we hire you over other candidates?', category: 'HR' },
    { id: '6', question: 'Explain a complex technical concept in simple terms.', category: 'Technical' },
];

const STORAGE_KEY = '@gradtrack_interview_prep';

export const InterviewPrepScreen = () => {
    const { colors, isPremium } = useTheme();
    const [questions, setQuestions] = useState<InterviewQuestion[]>(DEFAULT_QUESTIONS);
    const [selectedQuestion, setSelectedQuestion] = useState<InterviewQuestion | null>(null);
    const [draftAnswer, setDraftAnswer] = useState('');
    const [flashcardMode, setFlashcardMode] = useState(false);
    const [flashcardIndex, setFlashcardIndex] = useState(0);

    useEffect(() => {
        loadSavedAnswers();
    }, []);

    const loadSavedAnswers = async () => {
        const saved = await loadData<InterviewQuestion[]>(STORAGE_KEY);
        if (saved && saved.length > 0) {
            // Merge saved answers with default questions (in case we add new questions later)
            const merged = DEFAULT_QUESTIONS.map(dq => {
                const found = saved.find(s => s.id === dq.id);
                return found ? { ...dq, savedAnswer: found.savedAnswer } : dq;
            });
            setQuestions(merged);
        }
    };

    const handleSaveAnswer = () => {
        if (!selectedQuestion) return;

        const isNewAnswer = !selectedQuestion.savedAnswer && draftAnswer.trim().length > 0;

        const updated = questions.map(q =>
            q.id === selectedQuestion.id ? { ...q, savedAnswer: draftAnswer } : q
        );

        setQuestions(updated);
        saveData(STORAGE_KEY, updated);
        setSelectedQuestion(null);

        // Gamification: Give 20 XP for preparing a new interview answer
        if (isNewAnswer) {
            addXp(20).catch(() => { });
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'HR': return colors.primary;
            case 'Behavioral': return '#8B5CF6';
            case 'Technical': return colors.success;
            default: return colors.textSecondary;
        }
    };

    const renderItem = ({ item, index }: { item: InterviewQuestion, index: number }) => {
        const isAnswered = !!item.savedAnswer && item.savedAnswer.length > 0;

        return (
            <Animated.View entering={FadeInUp.delay(index * 50).springify()} layout={Layout.springify()}>
                <Card style={[styles.questionCard, isAnswered && { borderColor: getCategoryColor(item.category) + '50', borderWidth: 1 }]}>
                    <View style={styles.cardHeader}>
                        <View style={[styles.badge, { backgroundColor: getCategoryColor(item.category) + '15' }]}>
                            <Text style={[styles.badgeText, { color: getCategoryColor(item.category) }]}>{item.category}</Text>
                        </View>
                        {isAnswered && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
                    </View>

                    <Text style={[styles.questionText, { color: colors.text }]}>{item.question}</Text>

                    {isAnswered ? (
                        <Text style={[styles.answerPreview, { color: colors.textSecondary }]} numberOfLines={2}>
                            "{item.savedAnswer}"
                        </Text>
                    ) : (
                        <Text style={[styles.answerPreview, { color: colors.danger + '80', fontStyle: 'italic' }]}>
                            Not prepared yet.
                        </Text>
                    )}

                    <Button
                        title={isAnswered ? "Edit Script" : "Write Script"}
                        variant={isAnswered ? "secondary" : "primary"}
                        size="small"
                        onPress={() => {
                            setSelectedQuestion(item);
                            setDraftAnswer(item.savedAnswer || '');
                        }}
                        style={{ marginTop: 12 }}
                    />
                </Card>
            </Animated.View>
        );
    };

    // --- Premium Flashcard Feature ---
    const startFlashcards = () => {
        if (!isPremium) {
            Alert.alert('Premium Required', 'Flashcard Practice Mode is a Premium feature. Unlock it to practice like a pro!');
            return;
        }
        const answeredQs = questions.filter(q => q.savedAnswer);
        if (answeredQs.length === 0) {
            Alert.alert('No Scripts Yet', 'Write at least one answer script before using Flashcard mode!');
            return;
        }
        // Shuffle for practice
        setFlashcardIndex(0);
        setFlashcardMode(true);
    };

    const nextFlashcard = () => {
        const answeredQs = questions.filter(q => q.savedAnswer);
        if (flashcardIndex < answeredQs.length - 1) {
            setFlashcardIndex(prev => prev + 1);
        } else {
            setFlashcardMode(false);
            Alert.alert('Session Complete! 🎉', 'Great practice session! You are ready to ace that interview.');
        }
    };

    return (
        <ScreenWrapper>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Interview Scripts</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Never blank out again. 🎤</Text>
            </View>

            <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                    <Text style={[styles.statNum, { color: colors.text }]}>{questions.filter(q => q.savedAnswer).length}/{questions.length}</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Prepared</Text>
                </View>
                <Button
                    title="Flashcard Practice"
                    icon={<Ionicons name="flash-outline" size={18} color="#fff" style={{ marginRight: 6 }} />}
                    onPress={startFlashcards}
                />
            </View>

            <FlatList
                data={questions}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />

            {/* Answer Editor Modal */}
            <Modal visible={!!selectedQuestion} transparent animationType="fade">
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <Animated.View entering={SlideInDown.springify()} exiting={SlideOutDown} style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        {selectedQuestion && (
                            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                                <View style={styles.modalHeader}>
                                    <Text style={[styles.modalTitle, { color: colors.text }]}>Draft Your Script</Text>
                                    <TouchableOpacity onPress={() => setSelectedQuestion(null)}>
                                        <Ionicons name="close" size={28} color={colors.textSecondary} />
                                    </TouchableOpacity>
                                </View>

                                <Text style={[styles.modalQuestionText, { color: colors.primary }]}>Q: {selectedQuestion.question}</Text>

                                <Input
                                    label="Your Answer"
                                    value={draftAnswer}
                                    onChangeText={setDraftAnswer}
                                    multiline
                                    numberOfLines={8}
                                    placeholder="Type exactly how you would say it..."
                                    style={{ height: 160, textAlignVertical: 'top' }}
                                />

                                <Button title="Save Script (+20 XP)" onPress={handleSaveAnswer} style={{ marginTop: 24, marginBottom: 40 }} size="large" />
                            </ScrollView>
                        )}
                    </Animated.View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Premium Flashcard Mode Modal */}
            <Modal visible={flashcardMode} transparent animationType="slide">
                <View style={[styles.flashcardOverlay, { backgroundColor: colors.background }]}>
                    <SafeAreaView style={{ flex: 1, padding: 24 }}>
                        <TouchableOpacity onPress={() => setFlashcardMode(false)} style={styles.closeBtn}>
                            <Ionicons name="close" size={32} color={colors.text} />
                        </TouchableOpacity>

                        {questions.filter(q => q.savedAnswer)[flashcardIndex] && (
                            <View style={styles.flashcardContent}>
                                <Text style={[styles.fcCategory, { color: colors.primary }]}>
                                    {questions.filter(q => q.savedAnswer)[flashcardIndex].category} Question
                                </Text>
                                <Text style={[styles.fcQuestion, { color: colors.text }]}>
                                    {questions.filter(q => q.savedAnswer)[flashcardIndex].question}
                                </Text>

                                <ScrollView style={styles.fcAnswerScroll}>
                                    <Text style={[styles.fcAnswer, { color: colors.textSecondary }]}>
                                        {questions.filter(q => q.savedAnswer)[flashcardIndex].savedAnswer}
                                    </Text>
                                </ScrollView>

                                <Button title="Next Question" onPress={nextFlashcard} size="large" pulse />
                            </View>
                        )}
                    </SafeAreaView>
                </View>
            </Modal>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: 16,
        paddingTop: 16,
    },
    title: {
        fontSize: 28,
        fontFamily: typography.fontFamily.bold,
    },
    subtitle: {
        fontSize: 16,
        marginTop: 4,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginTop: 16,
        marginBottom: 8,
    },
    statBox: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    statNum: {
        fontSize: 22,
        fontFamily: typography.fontFamily.bold,
    },
    statLabel: {
        fontSize: 14,
        marginLeft: 6,
        fontFamily: typography.fontFamily.medium,
    },
    listContent: {
        padding: 16,
        paddingBottom: 40,
    },
    questionCard: {
        padding: 16,
        marginBottom: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    badgeText: {
        fontSize: 12,
        fontFamily: typography.fontFamily.bold,
    },
    questionText: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 8,
        lineHeight: 22,
    },
    answerPreview: {
        fontSize: 14,
        fontFamily: typography.fontFamily.regular,
        lineHeight: 20,
        marginBottom: 8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        minHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontFamily: typography.fontFamily.bold,
    },
    modalQuestionText: {
        fontSize: 18,
        fontFamily: typography.fontFamily.semiBold,
        marginBottom: 24,
        lineHeight: 24,
    },
    // Flashcard UI
    flashcardOverlay: {
        flex: 1,
    },
    closeBtn: {
        alignSelf: 'flex-end',
        marginBottom: 40,
    },
    flashcardContent: {
        flex: 1,
        justifyContent: 'center',
    },
    fcCategory: {
        fontSize: 16,
        fontFamily: typography.fontFamily.bold,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 16,
    },
    fcQuestion: {
        fontSize: 32,
        fontFamily: typography.fontFamily.bold,
        lineHeight: 40,
        marginBottom: 40,
    },
    fcAnswerScroll: {
        flex: 1,
        marginBottom: 24,
    },
    fcAnswer: {
        fontSize: 20,
        fontFamily: typography.fontFamily.medium,
        lineHeight: 32,
    },
});
