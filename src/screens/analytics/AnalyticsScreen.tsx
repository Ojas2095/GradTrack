import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, ActivityIndicator } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { useTheme } from '../../theme/ThemeContext';
import { typography } from '../../theme/typography';
import { loadData } from '../../services/storage';
import { Semester } from '../../utils/calculations';
import { LineChart, PieChart } from 'react-native-chart-kit';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// Keep in sync with PlacementScreen
type PlacementStatus = 'Applied' | 'OA Cleared' | 'Interview' | 'Rejected' | 'Selected';
interface Application {
    id: string;
    status: PlacementStatus;
}
interface Internship {
    id: string;
    company: string;
}

export const AnalyticsScreen = () => {
    const { colors, theme } = useTheme();

    const [loading, setLoading] = useState(true);
    const [cgpaData, setCgpaData] = useState<Semester[]>([]);
    const [placementApps, setPlacementApps] = useState<Application[]>([]);
    const [internships, setInternships] = useState<Internship[]>([]);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            const [semesters, placements, interns] = await Promise.all([
                loadData<Semester[]>('@gradtrack_current_cgpa_semesters'),
                loadData<Application[]>('@gradtrack_placement_applications'),
                loadData<Internship[]>('@gradtrack_internships'),
            ]);

            setCgpaData(semesters || []);
            setPlacementApps(placements || []);
            setInternships(interns || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const getCgpaChartData = () => {
        // Filter out empty semesters
        const validSems = cgpaData.filter(s => s.sgpa && s.sgpa > 0);
        if (validSems.length === 0) return null;

        const labels = validSems.map((_, i) => `S${i + 1}`);
        const data = validSems.map(s => s.sgpa);

        return {
            labels: labels.length > 8 ? labels.slice(-8) : labels,
            datasets: [
                {
                    data: data.length > 8 ? data.slice(-8) : data,
                },
            ],
        };
    };

    const getPlacementPieData = () => {
        if (placementApps.length === 0) return null;

        const counts = {
            'Applied': 0,
            'OA Cleared': 0,
            'Interview': 0,
            'Selected': 0,
            'Rejected': 0,
        };

        placementApps.forEach(app => {
            if (counts[app.status] !== undefined) {
                counts[app.status]++;
            }
        });

        // Use elite theme-aware colors
        return [
            { name: 'Applied', count: counts['Applied'], color: colors.primary, legendFontColor: colors.textSecondary },
            { name: 'OA Cleared', count: counts['OA Cleared'], color: '#8B5CF6', legendFontColor: colors.textSecondary }, // Purple
            { name: 'Interview', count: counts['Interview'], color: colors.warning, legendFontColor: colors.textSecondary },
            { name: 'Selected', count: counts['Selected'], color: colors.success, legendFontColor: colors.textSecondary },
            { name: 'Rejected', count: counts['Rejected'], color: colors.danger, legendFontColor: colors.textSecondary },
        ].filter(item => item.count > 0); // Only show statuses that have at least 1 app
    };

    if (loading) {
        return (
            <ScreenWrapper>
                <View style={[styles.center, { flex: 1 }]}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            </ScreenWrapper>
        );
    }

    const lineData = getCgpaChartData();
    const pieData = getPlacementPieData();

    return (
        <ScreenWrapper>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={[styles.title, { color: colors.text }]}>Visual Analytics</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your academic and career progress at a glance.</Text>
                </View>

                {/* KPI Cards Row */}
                <Animated.View entering={FadeInUp.delay(100).springify()} style={styles.kpiRow}>
                    <Card style={[styles.kpiCard, { borderColor: colors.border, borderWidth: 1 }]}>
                        <Ionicons name="briefcase" size={24} color={colors.primary} />
                        <Text style={[styles.kpiValue, { color: colors.text }]}>{placementApps.length}</Text>
                        <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Apps</Text>
                    </Card>
                    <Card style={[styles.kpiCard, { borderColor: colors.border, borderWidth: 1 }]}>
                        <Ionicons name="star" size={24} color={colors.success} />
                        <Text style={[styles.kpiValue, { color: colors.text }]}>
                            {placementApps.filter(a => a.status === 'Selected').length}
                        </Text>
                        <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Offers</Text>
                    </Card>
                    <Card style={[styles.kpiCard, { borderColor: colors.border, borderWidth: 1 }]}>
                        <Ionicons name="laptop" size={24} color={'#8B5CF6'} />
                        <Text style={[styles.kpiValue, { color: colors.text }]}>{internships.length}</Text>
                        <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Internships</Text>
                    </Card>
                </Animated.View>

                {/* CGPA Trend Chart */}
                <Animated.View entering={FadeInUp.delay(200).springify()}>
                    <Card style={styles.chartCard}>
                        <View style={styles.chartHeader}>
                            <Ionicons name="trending-up" size={20} color={colors.primary} />
                            <Text style={[styles.chartTitle, { color: colors.text }]}>CGPA Trajectory</Text>
                        </View>
                        {lineData ? (
                            <LineChart
                                data={lineData}
                                width={width - 64}
                                height={220}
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
                                        r: "5",
                                        strokeWidth: "2",
                                        stroke: colors.background,
                                    }
                                }}
                                bezier
                                style={styles.chart}
                            />
                        ) : (
                            <View style={[styles.emptyChart, { backgroundColor: colors.background }]}>
                                <Text style={{ color: colors.textSecondary, fontFamily: typography.fontFamily.medium }}>
                                    Add semesters in CGPA calculator to see trends.
                                </Text>
                            </View>
                        )}
                    </Card>
                </Animated.View>

                {/* Placement Funnel Pie Chart */}
                <Animated.View entering={FadeInUp.delay(300).springify()}>
                    <Card style={styles.chartCard}>
                        <View style={styles.chartHeader}>
                            <Ionicons name="pie-chart" size={20} color={colors.primary} />
                            <Text style={[styles.chartTitle, { color: colors.text }]}>Placement Funnel</Text>
                        </View>

                        {pieData && pieData.length > 0 ? (
                            <PieChart
                                data={pieData}
                                width={width - 64}
                                height={200}
                                chartConfig={{
                                    color: (opacity = 1) => `rgba(26, 255, 146, ${opacity})`,
                                }}
                                accessor={"count"}
                                backgroundColor={"transparent"}
                                paddingLeft={"5"}
                                absolute // shows absolute numbers instead of percentages
                            />
                        ) : (
                            <View style={[styles.emptyChart, { backgroundColor: colors.background }]}>
                                <Text style={{ color: colors.textSecondary, fontFamily: typography.fontFamily.medium }}>
                                    Track job applications to see your funnel.
                                </Text>
                            </View>
                        )}
                    </Card>
                </Animated.View>

            </ScrollView>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        paddingVertical: 16,
        paddingBottom: 40,
    },
    center: {
        alignItems: 'center',
        justifyContent: 'center'
    },
    header: {
        marginBottom: 24,
        paddingHorizontal: 4,
    },
    title: {
        fontSize: 32,
        fontFamily: typography.fontFamily.bold,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.medium,
        marginTop: 4,
    },
    kpiRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    kpiCard: {
        flex: 1,
        marginHorizontal: 4,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    kpiValue: {
        fontSize: 24,
        fontFamily: typography.fontFamily.bold,
        marginTop: 8,
    },
    kpiLabel: {
        fontSize: 12,
        fontFamily: typography.fontFamily.semiBold,
        marginTop: 4,
    },
    chartCard: {
        marginBottom: 20,
        padding: 16,
    },
    chartHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    chartTitle: {
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
        marginLeft: 8,
    },
    chart: {
        marginVertical: 8,
        borderRadius: 16,
        alignSelf: 'center',
    },
    emptyChart: {
        height: 150,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    }
});
