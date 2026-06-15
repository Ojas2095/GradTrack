import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, KeyboardAvoidingView, ScrollView, Platform, Linking } from 'react-native';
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

const emptyLottie = Platform.OS !== 'web' ? require('./empty1.json') : null;

type ProjectStatus = 'Planning' | 'In Progress' | 'Completed' | 'Deployed';

interface Project {
    id: string;
    title: string;
    description: string;
    techStack: string[];
    githubUrl?: string;
    liveUrl?: string;
    status: ProjectStatus;
}

const STATUS_OPTIONS = [
    { label: 'Planning', value: 'Planning' },
    { label: 'In Progress', value: 'In Progress' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Deployed', value: 'Deployed' },
];

const STORAGE_KEY = '@gradtrack_projects';

export const ProjectTrackerScreen = () => {
    const { colors } = useTheme();
    const [projects, setProjects] = useState<Project[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [techStackString, setTechStackString] = useState('');
    const [githubUrl, setGithubUrl] = useState('');
    const [liveUrl, setLiveUrl] = useState('');
    const [status, setStatus] = useState<ProjectStatus>('Planning');

    useEffect(() => {
        loadSavedProjects();
    }, []);

    useEffect(() => {
        saveData(STORAGE_KEY, projects);
    }, [projects]);

    const loadSavedProjects = async () => {
        const saved = await loadData<Project[]>(STORAGE_KEY);
        if (saved) {
            setProjects(saved);
        }
    };

    const openForm = (project?: Project) => {
        if (project) {
            setEditingId(project.id);
            setTitle(project.title);
            setDescription(project.description);
            setTechStackString(project.techStack?.join(', ') || '');
            setGithubUrl(project.githubUrl || '');
            setLiveUrl(project.liveUrl || '');
            setStatus(project.status);
        } else {
            setEditingId(null);
            setTitle('');
            setDescription('');
            setTechStackString('');
            setGithubUrl('');
            setLiveUrl('');
            setStatus('Planning');
        }
        setModalVisible(true);
    };

    const saveForm = () => {
        if (!title.trim()) return;

        const techArray = techStackString.split(',').map(s => s.trim()).filter(s => s.length > 0);

        if (editingId) {
            setProjects(projects.map(p => p.id === editingId ? {
                id: editingId, title, description, status, techStack: techArray, githubUrl, liveUrl
            } : p));
        } else {
            setProjects([{
                id: Date.now().toString(), title, description, status, techStack: techArray, githubUrl, liveUrl
            }, ...projects]);
        }
        setModalVisible(false);
    };

    const removeProject = (id: string) => {
        setProjects(projects.filter(p => p.id !== id));
    };

    const getStatusColor = (s: ProjectStatus) => {
        switch (s) {
            case 'Deployed': return colors.success;
            case 'Completed': return colors.primary;
            case 'In Progress': return colors.warning;
            case 'Planning': return '#8B5CF6';
            default: return colors.textSecondary;
        }
    };

    const openLink = async (url?: string) => {
        if (!url) return;
        let formattedUrl = url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            formattedUrl = 'https://' + url;
        }
        try {
            await Linking.openURL(formattedUrl);
        } catch (e) {
            console.log("Could not open", formattedUrl);
        }
    };

    const renderItem = ({ item, index }: { item: Project, index: number }) => (
        <Animated.View entering={FadeInUp.delay(index * 100).springify()} layout={Layout.springify()}>
            <Card style={styles.projectCard}>
                <View style={styles.cardHeader}>
                    <View style={styles.titleInfo}>
                        <Text style={[styles.titleText, { color: colors.text }]}>{item.title}</Text>
                        <Text style={[styles.descText, { color: colors.textSecondary }]} numberOfLines={2}>{item.description || 'No description'}</Text>
                    </View>
                    <View style={styles.actions}>
                        <TouchableOpacity onPress={() => openForm(item)} style={styles.iconBtn}>
                            <Ionicons name="pencil-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => removeProject(item.id)} style={styles.iconBtn}>
                            <Ionicons name="trash-outline" size={20} color={colors.danger} />
                        </TouchableOpacity>
                    </View>
                </View>

                {item.techStack && item.techStack.length > 0 && (
                    <View style={styles.techContainer}>
                        {item.techStack.map((tech, idx) => (
                            <View key={idx} style={[styles.techTag, { backgroundColor: colors.textSecondary + '20' }]}>
                                <Text style={[styles.techText, { color: colors.text }]}>{tech}</Text>
                            </View>
                        ))}
                    </View>
                )}

                <View style={styles.cardFooter}>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                        <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
                        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{item.status}</Text>
                    </View>

                    <View style={styles.linkButtons}>
                        {item.githubUrl ? (
                            <TouchableOpacity onPress={() => openLink(item.githubUrl)} style={styles.linkIcon}>
                                <Ionicons name="logo-github" size={22} color={colors.text} />
                            </TouchableOpacity>
                        ) : null}
                        {item.liveUrl ? (
                            <TouchableOpacity onPress={() => openLink(item.liveUrl)} style={styles.linkIcon}>
                                <Ionicons name="globe-outline" size={22} color={colors.primary} />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>
            </Card>
        </Animated.View>
    );

    return (
        <ScreenWrapper>
            <FlatList
                data={projects}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        {Platform.OS !== 'web' && (
                            <LottieView
                                source={emptyLottie}
                                autoPlay
                                loop
                                style={{ width: 150, height: 150 }}
                            />
                        )}
                        <Text style={[styles.emptyTextTitle, { color: colors.text }]}>No projects tracked yet.</Text>
                        <Text style={[styles.emptyTextSub, { color: colors.textSecondary }]}>Document your hackathon builds and personal projects here!</Text>
                    </View>
                }
            />
            <View style={styles.fabContainer}>
                <Button title="+ Add Project" onPress={() => openForm()} size="large" pulse={true} />
            </View>

            <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>{editingId ? 'Edit Project' : 'New Project'}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                            <Input label="Project Title" placeholder="e.g. Weather AI App" value={title} onChangeText={setTitle} />
                            <Input label="Short Description" placeholder="e.g. Predicts weather via AI" value={description} onChangeText={setDescription} />
                            <Input label="Tech Stack" placeholder="e.g. React Native, Python, Firebase" value={techStackString} onChangeText={setTechStackString} />

                            <View style={styles.urlsContainer}>
                                <Input containerStyle={{ flex: 1, marginRight: 8 }} label="GitHub Link" placeholder="github.com/my/project" value={githubUrl} onChangeText={setGithubUrl} />
                                <Input containerStyle={{ flex: 1 }} label="Live Demo Link" placeholder="myproject.com" value={liveUrl} onChangeText={setLiveUrl} />
                            </View>

                            <Select
                                label="Status"
                                options={STATUS_OPTIONS}
                                value={status}
                                onSelect={(v) => setStatus(v as ProjectStatus)}
                            />
                            <Button title="Save Project" onPress={saveForm} style={styles.saveBtn} size="large" />
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    listContent: {
        paddingVertical: 16,
        paddingBottom: 100,
    },
    projectCard: {
        padding: 16,
        marginBottom: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    titleInfo: {
        flex: 1,
    },
    titleText: {
        fontSize: 18,
        fontFamily: typography.fontFamily.bold,
        marginBottom: 4,
    },
    descText: {
        fontSize: 14,
        fontFamily: typography.fontFamily.medium,
        lineHeight: 20,
    },
    actions: {
        flexDirection: 'row',
    },
    iconBtn: {
        padding: 6,
        marginLeft: 8,
    },
    techContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 16,
    },
    techTag: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        marginRight: 6,
        marginBottom: 6,
    },
    techText: {
        fontSize: 11,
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
    linkButtons: {
        flexDirection: 'row',
    },
    linkIcon: {
        marginLeft: 12,
    },
    urlsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between'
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
