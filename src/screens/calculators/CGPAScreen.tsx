import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Card } from '../../components/Card';
import { useTheme } from '../../theme/ThemeContext';
import { Semester, calculateCGPA } from '../../utils/calculations';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { LineChart } from 'react-native-chart-kit';

const STORAGE_KEY = '@gradtrack_current_cgpa_semesters';
const { width } = Dimensions.get('window');

export const CGPAScreen = () => {
    const { colors, theme } = useTheme();
    const [semesters, setSemesters] = useState<Semester[]>([]);
    const [cgpa, setCgpa] = useState<number>(0);

    useEffect(() => {
        loadSavedSemesters();
    }, []);

    useEffect(() => {
        const newCgpa = calculateCGPA(semesters);
        setCgpa(newCgpa);
        saveData(STORAGE_KEY, semesters);
    }, [semesters]);

    const loadSavedSemesters = async () => {
        const saved = await loadData<Semester[]>(STORAGE_KEY);
        if (saved && saved.length > 0) {
            setSemesters(saved);
        } else {
            addSemester();
        }
    };

    const addSemester = () => {
        const newSem: Semester = {
            id: Date.now().toString() + Math.random().toString(),
            name: `Semester ${semesters.length + 1}`,
            sgpa: 0,
            totalCredits: 20, // Default typical credits per sem
        };
        setSemesters([...semesters, newSem]);
    };

    const removeSemester = (id: string) => {
        setSemesters(semesters.filter(s => s.id !== id));
    };

    const updateSemester = (id: string, field: keyof Semester, value: string) => {
        setSemesters(semesters.map(s => {
            if (s.id === id) {
                if (field === 'name') return { ...s, name: value };

                // Parse numbers safely
                const numVal = parseFloat(value);
                if (!isNaN(numVal)) {
                    return { ...s, [field]: numVal };
                } else if (value === '') {
                    return { ...s, [field]: 0 };
                }
            }
            return s;
        }));
    };

    const clearAll = () => {
        Alert.alert('Clear All', 'Are you sure you want to clear all semesters?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear', style: 'destructive', onPress: () => {
                    setSemesters([]);
                    setTimeout(addSemester, 10);
                }
            },
        ]);
    };

    const renderSemester = ({ item, index }: { item: Semester; index: number }) => (
        <Animated.View entering={FadeInUp.delay(index * 100).springify()} layout={Layout.springify()}>
            <Card style={styles.semesterCard}>
                <View style={styles.cardHeader}>
                    <Input
                        containerStyle={styles.nameInput}
                        value={item.name}
                        onChangeText={(t) => updateSemester(item.id, 'name', t)}
                        placeholder={`Semester ${index + 1}`}
                    />
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => removeSemester(item.id)}>
                        <Ionicons name="trash-outline" size={20} color={colors.danger} />
                    </TouchableOpacity>
                </View>
                <View style={styles.row}>
                    <Input
                        containerStyle={styles.flex1}
                        label="Total Credits"
                        value={item.totalCredits ? item.totalCredits.toString() : ''}
                        onChangeText={(t) => updateSemester(item.id, 'totalCredits', t)}
                        keyboardType="numeric"
                        placeholder="e.g. 20"
                    />
                    <View style={styles.spacer} />
                    <Input
                        containerStyle={styles.flex1}
                        label="SGPA"
                        value={item.sgpa ? item.sgpa.toString() : ''}
                        onChangeText={(t) => updateSemester(item.id, 'sgpa', t)}
                        keyboardType="numeric"
                        placeholder="e.g. 8.5"
                    />
                </View>
            </Card>
        </Animated.View>
    );

    const getChartData = () => {
        const labels = semesters.map((_, i) => `S${i + 1}`);
        const data = semesters.map(s => s.sgpa || 0);

        // ChartKit requires at least 1 data point
        if (data.length === 0) return { labels: ['S1'], datasets: [{ data: [0] }] };

        return {
            labels: labels.length > 6 ? labels.slice(-6) : labels, // Show last 6 sems on chart to avoid crowding
            datasets: [
                {
                    data: data.length > 6 ? data.slice(-6) : data,
                },
            ],
        };
    };

    return (
        <ScreenWrapper>
            <View style={[styles.header, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View>
                    <Text style={[styles.cgpaLabel, { color: colors.textSecondary }]}>Overall CGPA</Text>
                    <Text style={[styles.cgpaValue, { color: colors.primary }]}>{cgpa.toFixed(2)}</Text>
                </View>
                <Button title="Clear All" variant="ghost" size="small" onPress={clearAll} />
            </View>

            {/* Performance Chart (GenZ Feature) */}
            {semesters.length > 1 && semesters.some(s => s.sgpa > 0) && (
                <Animated.View entering={FadeInUp.springify()}>
                    <Card style={styles.chartCard}>
                        <Text style={[styles.chartTitle, { color: colors.text }]}>Performance Trend</Text>
                        <LineChart
                            data={getChartData()}
                            width={width - 64} // padding
                            height={180}
                            yAxisLabel=""
                            yAxisSuffix=""
                            chartConfig={{
                                backgroundColor: 'transparent',
                                backgroundGradientFrom: 'transparent',
                                backgroundGradientTo: 'transparent',
                                decimalPlaces: 2,
                                color: (opacity = 1) => colors.primary + Math.round(opacity * 255).toString(16).padStart(2, '0'),
                                labelColor: (opacity = 1) => colors.textSecondary,
                                style: { borderRadius: 16 },
                                propsForDots: {
                                    r: "6",
                                    strokeWidth: "2",
                                    stroke: colors.background,
                                }
                            }}
                            bezier
                            style={styles.chart}
                        />
                    </Card>
                </Animated.View>
            )}

            <FlatList
                data={semesters}
                keyExtractor={item => item.id}
                renderItem={renderSemester}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={
                    <Button
                        title="+ Add Semester"
                        variant="secondary"
                        onPress={addSemester}
                        style={styles.addBtn}
                    />
                }
            />
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    header: {
        padding: 20,
        borderRadius: 24, // Increased for glassmorphism trend
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 16,
        borderWidth: 1,
        // Removed heavy shadow for a cleaner, modern look
    },
    cgpaLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    cgpaValue: {
        fontSize: 40,
        fontWeight: '800', // Made bolder
        marginTop: 4,
    },
    chartCard: {
        marginBottom: 16,
        padding: 16,
        alignItems: 'center',
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: '600',
        alignSelf: 'flex-start',
        marginBottom: 12,
        marginLeft: 8,
    },
    chart: {
        marginVertical: 8,
        borderRadius: 16,
    },
    listContent: {
        paddingBottom: 40,
    },
    semesterCard: {
        marginBottom: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    nameInput: {
        flex: 1,
        marginBottom: 4,
    },
    deleteBtn: {
        padding: 10,
        marginLeft: 8,
        marginBottom: 4,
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
