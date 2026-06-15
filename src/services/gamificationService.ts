import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const XP_STORAGE_KEY = '@gradtrack_user_xp';

export interface LevelThreshold {
    level: number;
    title: string;
    minXp: number;
}

export const LEVEL_THRESHOLDS: LevelThreshold[] = [
    { level: 1, title: 'Novice Scholar', minXp: 0 },
    { level: 2, title: 'Consistent Learner', minXp: 100 },
    { level: 3, title: 'Intern Hustler', minXp: 300 },
    { level: 4, title: 'Interview Slayer', minXp: 600 },
    { level: 5, title: 'Placement Prodigy', minXp: 1000 },
    { level: 6, title: 'GradTrack Legend', minXp: 2000 },
];

export const getXp = async (): Promise<number> => {
    try {
        const storedXp = await AsyncStorage.getItem(XP_STORAGE_KEY);
        return storedXp ? parseInt(storedXp, 10) : 0;
    } catch {
        return 0;
    }
};

/** Helper: get level object from raw XP number */
const getLevel = (xp: number): LevelThreshold => {
    let current = LEVEL_THRESHOLDS[0];
    for (const threshold of LEVEL_THRESHOLDS) {
        if (xp >= threshold.minXp) current = threshold;
        else break;
    }
    return current;
};

/**
 * Awards XP to the user. Detects level-up events and fires a
 * congratulatory push notification if the user just crossed a new level.
 */
export const addXp = async (amount: number): Promise<number> => {
    try {
        const currentXp = await getXp();
        const newXp = currentXp + amount;
        await AsyncStorage.setItem(XP_STORAGE_KEY, newXp.toString());

        // Detect level-up and fire milestone notification
        const oldLevel = getLevel(currentXp);
        const newLevel = getLevel(newXp);
        if (newLevel.level > oldLevel.level && Platform.OS !== 'web') {
            try {
                const { sendMilestoneNotification } = require('./notifications/notificationService');
                await sendMilestoneNotification(
                    `Level Up! You're now a ${newLevel.title} 🏆`,
                    `Keep grinding — you just hit Level ${newLevel.level}. That placement offer is getting closer!`
                );
            } catch (_) { /* Silently fail if notifications not set up */ }
        }

        return newXp;
    } catch {
        return 0;
    }
};

export const getUserLevel = (currentXp: number): { levelInfo: LevelThreshold, nextLevelInfo: LevelThreshold | null, progressPercent: number } => {
    let currentLevelIndex = 0;

    for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
        if (currentXp >= LEVEL_THRESHOLDS[i].minXp) {
            currentLevelIndex = i;
        } else {
            break;
        }
    }

    const currentLevel = LEVEL_THRESHOLDS[currentLevelIndex];
    const nextLevel = currentLevelIndex + 1 < LEVEL_THRESHOLDS.length ? LEVEL_THRESHOLDS[currentLevelIndex + 1] : null;

    let progressPercent = 100;
    if (nextLevel) {
        const xpRequiredForNext = nextLevel.minXp - currentLevel.minXp;
        const xpGainedInCurrent = currentXp - currentLevel.minXp;
        progressPercent = Math.min((xpGainedInCurrent / xpRequiredForNext) * 100, 100);
    }

    return {
        levelInfo: currentLevel,
        nextLevelInfo: nextLevel,
        progressPercent
    };
};
