import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, KeyboardAvoidingView, ScrollView, Platform, Alert } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Card } from '../../components/Card';
import { Select } from '../../components/Select';
import { useTheme } from '../../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { saveData, loadData } from '../../services/storage';
import Animated, { FadeInUp, Layout } from 'react-native-reanimated';
import { typography } from '../../theme/typography';
import LottieView from 'lottie-react-native';
import { addXp } from '../../services/gamificationService';
import ConfettiCannon from 'react-native-confetti-cannon';

type InternshipStatus = 'Applied' | 'Assessment' | 'Interview' | 'Rejected' | 'Selected';

interface Internship {
    id: string;
    company: string;
    duration: string;
    stipend: string;
    status: InternshipStatus;
    skills: string[]; // GenZ feature: Skill Tags
}

const STATUS_OPTIONS = [
    { label: 'Applied', value: 'Applied' },
    { label: 'Assessment', value: 'Assessment' },
    { label: 'Interview', value: 'Interview' },
    { label: 'Selected', value: 'Selected' },
    { label: 'Rejected', value: 'Rejected' },
];

const STORAGE_KEY = '@gradtrack_internships';

export const InternshipScreen = () => {
    const { colors } = useTheme();
    const [apps, setApps] = useState<Internship[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showConfetti, setShowConfetti] = useState(false);

    // Form State
    const [company, setCompany] = useState('');
    const [duration, setDuration] = useState('');
    const [stipend, setStipend] = useState('');
    const [status, setStatus] = useState<InternshipStatus>('Applied');
    const [skillsString, setSkillsString] = useState('');

    useEffect(() => {
        loadSavedApps();
    }, []);

    useEffect(() => {
        saveData(STORAGE_KEY, apps);
    }, [apps]);

    const loadSavedApps = async () => {
        const saved = await loadData<Internship[]>(STORAGE_KEY);
        if (saved) {
            const migrated = saved.map(app => ({ ...app, skills: app.skills || [] }));
            setApps(migrated);
        }
    };

    const openForm = (app?: Internship) => {
        if (app) {
            setEditingId(app.id);
            setCompany(app.company);
            setDuration(app.duration);
            setStipend(app.stipend);
            setStatus(app.status);
            setSkillsString(app.skills?.join(', ') || '');
        } else {
            setEditingId(null);
            setCompany('');
            setDuration('');
            setStipend('');
            setStatus('Applied');
            setSkillsString('');
        }
        setModalVisible(true);
    };

    const saveForm = () => {
        if (!company.trim() || !duration.trim()) {
            Alert.alert('Missing Fields', 'Company name and duration are required.');
            return;
        }

        const skillsArray = skillsString.split(',').map(s => s.trim()).filter(s => s.length > 0);

        if (editingId) {
            // Detect if this edit bumped the status to 'Selected' for the first time
            const previous = apps.find(a => a.id === editingId);
            const wasPreviouslySelected = previous?.status === 'Selected';

            setApps(apps.map(a => a.id === editingId ? { id: editingId, company, duration, stipend, status, skills: skillsArray } : a));

            if (status === 'Selected' && !wasPreviouslySelected) {
                // ✅ Newly promoted to Selected — celebrate!
                setShowConfetti(true);
                setTimeout(() => setShowConfetti(false), 4000);
                addXp(100).catch(() => { }); // Bonus XP for landing an internship
            }
        } else {
            if (status === 'Selected') {
                setShowConfetti(true);
                setTimeout(() => setShowConfetti(false), 4000);
                addXp(100).catch(() => { }); // 100 XP for logging a direct 'Selected'
            } else {
                addXp(50).catch(() => { }); // 50 XP for any new internship tracked
            }
            setApps([{ id: Date.now().toString(), company, duration, stipend, status, skills: skillsArray }, ...apps]);
        }
        setModalVisible(false);
    };

    const removeApp = (id: string) => {
        setApps(apps.filter(a => a.id !== id));
    };

    const getStatusColor = (s: InternshipStatus) => {
        switch (s) {
            case 'Selected': return colors.success;
            case 'Rejected': return colors.danger;
            case 'Interview': return colors.warning;
            case 'Assessment': return '#8B5CF6'; // Purple
            case 'Applied': return colors.primary;
            default: return colors.textSecondary;
        }
    };

    const renderItem = ({ item, index }: { item: Internship, index: number }) => (
        <Animated.View entering={FadeInUp.delay(index * 100).springify()} layout={Layout.springify()}>
            <Card style={styles.appCard}>
                <View style={styles.cardHeader}>
                    <View style={styles.companyInfo}>
                        <Text style={[styles.companyText, { color: colors.text }]}>{item.company}</Text>
                        <Text style={[styles.durationText, { color: colors.textSecondary }]}>{item.duration}</Text>
                    </View>
                    <View style={styles.actions}>
                        <TouchableOpacity onPress={() => openForm(item)} style={styles.iconBtn}>
                            <Ionicons name="pencil-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removeApp(item.id)} style={styles.iconBtn}>
                            <Ionicons name="trash-outline" size={20} color={colors.danger} />
                        </TouchableOpacity>
                    </View>
                </View>

                {item.skills && item.skills.length > 0 && (
                    <View style={styles.skillsContainer}>
                        {item.skills.map((skill, idx) => (
                            <View key={idx} style={[styles.skillTag, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '40' }]}>
                                <Text style={[styles.skillText, { color: colors.primary }]}>{skill}</Text>
                            </View>
                        ))}
                    </View>
                )}

                <View style={styles.cardFooter}>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                        <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                    </View>
                    <Text style={[styles.stipendText, { color: colors.text }]}>{item.stipend ? `${item.stipend}` : 'Unpaid'}</Text>
                </View>
            </Card>
        </Animated.View>
    );

    return (
        <ScreenWrapper>
            <FlatList
                data={apps}
                keyExtractor={item => item.id}
                renderItem={renderItem}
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
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No internships added yet.</Text>
                    </View>
                }
            />
            <View style={styles.fabContainer}>
                <Button title="+ Add Internship" onPress={() => openForm()} size="large" pulse={true} />
            </View>

            <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>{editingId ? 'Edit Internship' : 'New Internship'}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                            <Input label="Company Name" placeholder="e.g. Google" value={company} onChangeText={setCompany} />
                            <Input label="Duration" placeholder="e.g. 2 Months (Summer)" value={duration} onChangeText={setDuration} />
                            <Input label="Stipend / Month" placeholder="e.g. 1,00,000 INR" value={stipend} onChangeText={setStipend} />
                            <Input label="Skills Tracked" placeholder="e.g. Next.js, GraphQL" value={skillsString} onChangeText={setSkillsString} />
                            <Select
                                label="Status"
                                options={STATUS_OPTIONS}
                                value={status}
                                onSelect={(v) => setStatus(v as InternshipStatus)}
                            />
                            <Button title="Save Internship" onPress={saveForm} style={styles.saveBtn} size="large" />
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
            {showConfetti && (
                <ConfettiCannon
                    count={150}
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
    listContent: {
        paddingVertical: 16,
        paddingBottom: 100,
    },
    appCard: {
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    companyInfo: {
        flex: 1,
    },
    companyText: {
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    durationText: {
        fontSize: 14,
        fontFamily: typography.fontFamily.medium,
    },
    actions: {
        flexDirection: 'row',
    },
    iconBtn: {
        padding: 6,
        marginLeft: 8,
    },
    skillsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 16,
    },
    skillTag: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        marginRight: 8,
        marginBottom: 8,
    },
    skillText: {
        fontSize: 12,
        fontFamily: typography.fontFamily.semiBold,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    statusText: {
        fontSize: 12,
        fontFamily: typography.fontFamily.semiBold,
    },
    stipendText: {
        fontSize: 14,
        fontFamily: typography.fontFamily.medium,
    },
    fabContainer: {
        position: 'absolute',
        bottom: 24,
        left: 16,
        right: 16,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        fontFamily: typography.fontFamily.medium,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        minHeight: '60%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
    },
    formContent: {
        padding: 20,
    },
    saveBtn: {
        marginTop: 20,
    },
});
