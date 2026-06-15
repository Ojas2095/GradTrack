import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Button } from '../../components/Button';
import { Select } from '../../components/Select';
import { Input } from '../../components/Input';
import { Card } from '../../components/Card';
import { useTheme } from '../../theme/ThemeContext';
import { Subject, Grade, calculateSGPA } from '../../utils/calculations';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import ConfettiCannon from 'react-native-confetti-cannon';
import { typography } from '../../theme/typography';

const GRADE_OPTIONS = [
    { label: 'O (10)', value: 'O' },
    { label: 'A+ (9)', value: 'A+' },
    { label: 'A (8)', value: 'A' },
    { label: 'B+ (7)', value: 'B+' },
    { label: 'B (6)', value: 'B' },
    { label: 'C (5)', value: 'C' },
    { label: 'P (4)', value: 'P' },
    { label: 'F (0)', value: 'F' },
    { label: 'Absent (0)', value: 'Absent' },
];

const CREDIT_OPTIONS = [
    { label: '1 Credit', value: 1 },
    { label: '2 Credits', value: 2 },
    { label: '3 Credits', value: 3 },
    { label: '4 Credits', value: 4 },
    { label: '5 Credits', value: 5 },
    { label: '6 Credits', value: 6 },
];

const STORAGE_KEY = '@gradtrack_current_sgpa_subjects';

export const SGPAScreen = () => {
    const { colors } = useTheme();
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [sgpa, setSgpa] = useState<number>(0);
    const [showConfetti, setShowConfetti] = useState(false);

    useEffect(() => {
        loadSavedSubjects();
    }, []);

    useEffect(() => {
        const newSgpa = calculateSGPA(subjects);
        setSgpa(newSgpa);
        saveData(STORAGE_KEY, subjects);

        // Trigger confetti for high SGPA if there are subjects
        if (newSgpa >= 9.0 && subjects.length > 0) {
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 3000);
        }
    }, [subjects]);

    const loadSavedSubjects = async () => {
        const saved = await loadData<Subject[]>(STORAGE_KEY);
        if (saved && saved.length > 0) {
            setSubjects(saved);
        } else {
            addSubject(); // Add an initial empty subject
        }
    };

    const addSubject = () => {
        const newSub: Subject = {
            id: Date.now().toString() + Math.random().toString(),
            name: `Subject ${subjects.length + 1}`,
            credits: 3,
            grade: '',
        };
        setSubjects([...subjects, newSub]);
    };

    const removeSubject = (id: string) => {
        setSubjects(subjects.filter(s => s.id !== id));
    };

    const updateSubject = (id: string, field: keyof Subject, value: any) => {
        setSubjects(subjects.map(s => s.id === id ? { ...s, [field]: value } : s));
    };

    const clearAll = () => {
        Alert.alert('Clear All', 'Are you sure you want to clear all subjects?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear', style: 'destructive', onPress: () => {
                    setSubjects([]);
                    setTimeout(addSubject, 10);
                }
            },
        ]);
    };

    const renderSubject = ({ item, index }: { item: Subject; index: number }) => (
        <Card style={styles.subjectCard}>
            <View style={styles.cardHeader}>
                <Input
                    containerStyle={styles.nameInput}
                    value={item.name}
                    onChangeText={(t) => updateSubject(item.id, 'name', t)}
                    placeholder={`Subject ${index + 1}`}
                />
                <TouchableOpacity style={styles.deleteBtn} onPress={() => removeSubject(item.id)}>
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                </TouchableOpacity>
            </View>
            <View style={styles.row}>
                <Select
                    containerStyle={styles.flex1}
                    options={CREDIT_OPTIONS}
                    value={item.credits}
                    onSelect={(v) => updateSubject(item.id, 'credits', v as number)}
                    placeholder="Credits"
                />
                <View style={styles.spacer} />
                <Select
                    containerStyle={styles.flex1}
                    options={GRADE_OPTIONS}
                    value={item.grade}
                    onSelect={(v) => updateSubject(item.id, 'grade', v as Grade)}
                    placeholder="Grade"
                />
            </View>
        </Card>
    );

    return (
        <ScreenWrapper>
            <View style={[styles.header, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View>
                    <Text style={[styles.sgpaLabel, { color: colors.textSecondary }]}>Calculated SGPA</Text>
                    <Text style={[styles.sgpaValue, { color: colors.primary }]}>{sgpa.toFixed(2)}</Text>
                </View>
                <Button title="Clear All" variant="ghost" size="small" onPress={clearAll} />
            </View>

            <FlatList
                data={subjects}
                keyExtractor={item => item.id}
                renderItem={renderSubject}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={
                    <Button
                        title="+ Add Subject"
                        variant="secondary"
                        onPress={addSubject}
                        style={styles.addBtn}
                    />
                }
            />
            {showConfetti && (
                <ConfettiCannon
                    count={100}
                    origin={{ x: -10, y: 0 }}
                    fadeOut={true}
                    fallSpeed={3000}
                />
            )}
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    header: {
        padding: 20,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 16,
        borderWidth: 1,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    sgpaLabel: {
        fontSize: 16,
        fontFamily: typography.fontFamily.medium,
    },
    sgpaValue: {
        fontSize: 36,
        fontFamily: typography.fontFamily.bold,
        marginTop: 4,
    },
    listContent: {
        paddingBottom: 40,
    },
    subjectCard: {
        marginBottom: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    nameInput: {
        flex: 1,
        marginBottom: 12,
    },
    deleteBtn: {
        padding: 10,
        marginLeft: 8,
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    flex1: {
        flex: 1,
        marginBottom: 0,
    },
    spacer: {
        width: 12,
    },
    addBtn: {
        marginTop: 8,
    }
});
