import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useTheme } from '../../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { typography } from '../../theme/typography';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import { addXp } from '../../services/gamificationService';

const emptyLottie = Platform.OS !== 'web' ? require('./empty3.json') : null;

interface SubjectAttendance {
    id: string;
    name: string;
    attended: number;
    total: number;
}

const STORAGE_KEY = '@gradtrack_attendance';

export const AttendanceScreen = () => {
    const { colors } = useTheme();
    const [subjects, setSubjects] = useState<SubjectAttendance[]>([]);
    const [newSubject, setNewSubject] = useState('');

    useEffect(() => {
        loadSavedData();
    }, []);

    useEffect(() => {
        saveData(STORAGE_KEY, subjects);
    }, [subjects]);

    const loadSavedData = async () => {
        const saved = await loadData<SubjectAttendance[]>(STORAGE_KEY);
        if (saved) setSubjects(saved);
    };

    const addSubject = () => {
        if (!newSubject.trim()) return;
        const newEntry: SubjectAttendance = {
            id: Date.now().toString(),
            name: newSubject.trim(),
            attended: 0,
            total: 0,
        };
        setSubjects([...subjects, newEntry]);
        setNewSubject('');
    };

    const removeSubject = (id: string) => {
        setSubjects(subjects.filter(s => s.id !== id));
    };

    const updateAttendance = (id: string, attendedDelta: number, totalDelta: number) => {
        setSubjects(subjects.map(sub => {
            if (sub.id === id) {
                const newAttended = Math.max(0, sub.attended + attendedDelta);
                const newTotal = Math.max(0, sub.total + totalDelta);

                // Prevent attended > total
                if (newAttended > newTotal) return sub;

                // Contextual Haptics
                if (attendedDelta > 0) {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    // Gamification: Give 10 XP per class attended
                    addXp(10).catch(() => { });
                } else if (totalDelta > 0 && attendedDelta === 0) {
                    // Bunked a class
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                }

                return { ...sub, attended: newAttended, total: newTotal };
            }
            return sub;
        }));
    };

    const calculatePercentage = (attended: number, total: number) => {
        if (total === 0) return 0;
        return (attended / total) * 100;
    };

    const getStatusMessage = (attended: number, total: number) => {
        if (total === 0) return { text: 'No classes yet', color: colors.textSecondary, type: 'neutral' };

        const percentage = calculatePercentage(attended, total);

        if (percentage >= 75) {
            // How many can they bunk?
            // (attended) / (total + x) >= 0.75 => x <= (attended / 0.75) - total
            const maxClasses = Math.floor((attended / 0.75) - total);
            if (maxClasses > 0) {
                return { text: `Safe to bunk ${maxClasses} classes 😌`, color: colors.success, type: 'safe' };
            } else {
                return { text: 'On the edge, cannot bunk! ⚠️', color: colors.warning, type: 'warning' };
            }
        } else {
            // How many MUST they attend?
            // (attended + x) / (total + x) >= 0.75
            // attended + x >= 0.75 * total + 0.75 * x
            // 0.25 * x >= 0.75 * total - attended
            // x >= (0.75 * total - attended) / 0.25
            const requiredClasses = Math.ceil((0.75 * total - attended) / 0.25);
            return { text: `Must attend next ${requiredClasses} classes 🚨`, color: colors.danger, type: 'danger' };
        }
    };

    const renderItem = ({ item, index }: { item: SubjectAttendance, index: number }) => {
        const percentage = calculatePercentage(item.attended, item.total);
        const status = getStatusMessage(item.attended, item.total);

        return (
            <Animated.View entering={FadeInUp.delay(index * 100).springify()} layout={Layout.springify()}>
                <Card style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.subjectName, { color: colors.text }]}>{item.name}</Text>
                        <TouchableOpacity onPress={() => removeSubject(item.id)}>
                            <Ionicons name="trash-outline" size={20} color={colors.danger} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.statsRow}>
                        <View style={styles.statBox}>
                            <Text style={[styles.statValue, { color: status.type === 'danger' ? colors.danger : colors.text }]}>
                                {percentage.toFixed(1)}%
                            </Text>
                            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Attendance</Text>
                        </View>

                        <View style={styles.controlsContainer}>
                            <View style={styles.controlGroup}>
                                <Text style={[styles.controlLabel, { color: colors.textSecondary }]}>Attended: {item.attended}</Text>
                                <View style={styles.buttonsRow}>
                                    <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.border }]} onPress={() => updateAttendance(item.id, -1, -1)}>
                                        <Ionicons name="remove" size={16} color={colors.text} />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.success + '20' }]} onPress={() => updateAttendance(item.id, 1, 1)}>
                                        <Ionicons name="add" size={16} color={colors.success} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.controlGroup}>
                                <Text style={[styles.controlLabel, { color: colors.textSecondary }]}>Bunked: {item.total - item.attended}</Text>
                                <View style={styles.buttonsRow}>
                                    <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.border }]} onPress={() => updateAttendance(item.id, 0, -1)}>
                                        <Ionicons name="remove" size={16} color={colors.text} />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.iconBtn, { backgroundColor: colors.danger + '20' }]} onPress={() => updateAttendance(item.id, 0, 1)}>
                                        <Ionicons name="add" size={16} color={colors.danger} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </View>

                    <View style={[styles.statusBanner, { backgroundColor: status.color + '15' }]}>
                        <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
                    </View>
                </Card>
            </Animated.View>
        );
    };

    return (
        <ScreenWrapper>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>Attendance Tracker</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Keep it above 75% focus 🎯</Text>
            </View>

            <View style={styles.addSection}>
                <View style={{ flex: 1, marginRight: 12 }}>
                    <Input
                        placeholder="Add new subject..."
                        value={newSubject}
                        onChangeText={setNewSubject}
                        onSubmitEditing={addSubject}
                    />
                </View>
                <Button title="Add" onPress={addSubject} style={{ marginTop: 6 }} />
            </View>

            <FlatList
                data={subjects}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <LottieView
                            source={require('./empty3.json')}
                            autoPlay
                            loop
                            style={{ width: 150, height: 150 }}
                        />
                        <Text style={[styles.emptyTextTitle, { color: colors.text }]}>No subjects tracking yet.</Text>
                        <Text style={[styles.emptyTextSub, { color: colors.textSecondary }]}>Add a subject above to calculate your 75% attendance criteria accurately.</Text>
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
    addSection: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        alignItems: 'center',
        marginBottom: 8,
    },
    listContent: {
        padding: 16,
        paddingBottom: 100,
    },
    card: {
        padding: 16,
        marginBottom: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    subjectName: {
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    statBox: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        borderColor: '#f0f0f0', // Placeholder, ideally dynamic based on %
    },
    statValue: {
        fontSize: 22,
        fontFamily: typography.fontFamily.bold,
    },
    statLabel: {
        fontSize: 10,
        fontFamily: typography.fontFamily.medium,
        marginTop: 2,
    },
    controlsContainer: {
        flex: 1,
        marginLeft: 24,
    },
    controlGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    controlLabel: {
        fontSize: 14,
        fontFamily: typography.fontFamily.semiBold,
    },
    buttonsRow: {
        flexDirection: 'row',
    },
    iconBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 8,
    },
    statusBanner: {
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    statusText: {
        fontFamily: typography.fontFamily.semiBold,
        fontSize: 14,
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
});
