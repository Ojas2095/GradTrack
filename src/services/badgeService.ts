import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadData } from './storage';
import { Semester, calculateCGPA } from '../utils/calculations';
import { Platform } from 'react-native';

interface Application { id: string; status: string; }
interface SubjectAttendance { id: string; name: string; attended: number; total: number; }

export interface Badge {
    id: string;
    title: string;
    description: string;
    icon: string;
    color: string;
    isUnlocked: boolean;
}

export const getBadges = async (): Promise<Badge[]> => {
    let cgpa = 0;
    let totalPlacements = 0;
    let totalInternships = 0;
    let lowestAttendance = 100;

    try {
        // Load CGPA
        const semesters = await loadData<Semester[]>('@gradtrack_current_cgpa_semesters');
        if (semesters && semesters.length > 0) {
            cgpa = calculateCGPA(semesters);
        }

        // Load Applications
        const placements = await loadData<Application[]>('@gradtrack_placement_applications') || [];
        const internships = await loadData<Application[]>('@gradtrack_internships') || [];
        totalPlacements = placements.length;
        totalInternships = internships.length;

        // Load Attendance
        const attendance = await loadData<SubjectAttendance[]>('@gradtrack_attendance') || [];
        if (attendance.length > 0) {
            attendance.forEach(sub => {
                const perc = sub.total === 0 ? 100 : (sub.attended / sub.total) * 100;
                if (perc < lowestAttendance) {
                    lowestAttendance = perc;
                }
            });
        }
    } catch (e) {
        console.error("Error evaluating badges:", e);
    }

    return [
        {
            id: 'b1',
            title: 'Academic Weapon',
            description: 'Achieved a CGPA of 9.0 or higher.',
            icon: 'flame',
            color: '#EF4444', // Red
            isUnlocked: cgpa >= 9.0,
        },
        {
            id: 'b2',
            title: 'The Grindset',
            description: 'Applied to 20 or more opportunities.',
            icon: 'briefcase',
            color: '#8B5CF6', // Purple
            isUnlocked: (totalPlacements + totalInternships) >= 20,
        },
        {
            id: 'b3',
            title: 'Living on the Edge',
            description: 'Maintained exactly 75% attendance in a subject.',
            icon: 'warning',
            color: '#F59E0B', // Amber
            isUnlocked: lowestAttendance >= 75.0 && lowestAttendance <= 75.9,
        },
        {
            id: 'b4',
            title: 'First Steps',
            description: 'Added your first application.',
            icon: 'footsteps',
            color: '#10B981', // Green
            isUnlocked: (totalPlacements + totalInternships) > 0,
        }
    ];
};

const SEEN_BADGES_KEY = '@gradtrack_seen_badges';

/**
 * Checks for newly unlocked badges and fires a push notification for each one
 * that has been unlocked for the first time. Call this on HomeScreen mount.
 */
export const checkAndNotifyNewBadges = async (): Promise<void> => {
    if (Platform.OS === 'web') return;
    try {
        const badges = await getBadges();
        const stored = await AsyncStorage.getItem(SEEN_BADGES_KEY);
        const seenIds: string[] = stored ? JSON.parse(stored) : [];

        const newlyUnlocked = badges.filter(b => b.isUnlocked && !seenIds.includes(b.id));

        if (newlyUnlocked.length > 0) {
            // Save all currently unlocked badges as seen
            const allUnlockedIds = badges.filter(b => b.isUnlocked).map(b => b.id);
            await AsyncStorage.setItem(SEEN_BADGES_KEY, JSON.stringify(allUnlockedIds));

            // Fire notifications for each newly unlocked badge
            const { sendMilestoneNotification } = require('./notifications/notificationService');
            for (const badge of newlyUnlocked) {
                await sendMilestoneNotification(
                    `🏅 Badge Unlocked: ${badge.title}`,
                    `${badge.description} Keep crushing it! 💪`
                );
            }
        }
    } catch (e) {
        console.warn('Badge notification check failed:', e);
    }
};

