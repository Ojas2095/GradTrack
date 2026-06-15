import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Platform } from 'react-native';

const RATING_KEY = '@gradtrack_rating_prompt';

type RatingData = {
    appOpenCount: number;
    placementCount: number;
    hasRated: boolean;
    lastPromptDate: string | null;
};

const defaults: RatingData = {
    appOpenCount: 0,
    placementCount: 0,
    hasRated: false,
    lastPromptDate: null,
};

const getRatingData = async (): Promise<RatingData> => {
    try {
        const stored = await AsyncStorage.getItem(RATING_KEY);
        return stored ? { ...defaults, ...JSON.parse(stored) } : defaults;
    } catch {
        return defaults;
    }
};

const saveRatingData = async (data: RatingData): Promise<void> => {
    try {
        await AsyncStorage.setItem(RATING_KEY, JSON.stringify(data));
    } catch { }
};

/** Call this every time the app opens (e.g., in HomeScreen useEffect). */
export const trackAppOpen = async (): Promise<void> => {
    const data = await getRatingData();
    if (data.hasRated) return;
    await saveRatingData({ ...data, appOpenCount: data.appOpenCount + 1 });
};

/** Call this when a new placement/internship is added. */
export const trackPlacementAdded = async (): Promise<void> => {
    const data = await getRatingData();
    if (data.hasRated) return;
    const newCount = data.placementCount + 1;
    await saveRatingData({ ...data, placementCount: newCount });
};

/**
 * Checks all conditions and shows a rating prompt if appropriate.
 * Safe to call on every focus — internally rate-limits itself.
 */
export const checkAndPromptRating = async (): Promise<void> => {
    if (Platform.OS === 'web') return;
    const data = await getRatingData();

    if (data.hasRated) return;

    // Don't prompt again within 14 days
    if (data.lastPromptDate) {
        const daysSince = (Date.now() - new Date(data.lastPromptDate).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince < 14) return;
    }

    // Trigger conditions: ≥3 placements tracked OR ≥10 app opens
    const shouldPrompt = data.placementCount >= 3 || data.appOpenCount >= 10;
    if (!shouldPrompt) return;

    // Update last prompt date
    await saveRatingData({ ...data, lastPromptDate: new Date().toISOString() });

    Alert.alert(
        '⭐ Enjoying GradTrack?',
        "You're on a great placement journey! A quick rating on the Play Store helps other students find us. It only takes 10 seconds! 🙏",
        [
            {
                text: '🚀 Rate Now',
                onPress: async () => {
                    await saveRatingData({ ...data, hasRated: true, lastPromptDate: new Date().toISOString() });
                    // On Android, ideally use In-App Review API (expo-store-review)
                    // For now, we mark as rated to avoid nagging
                },
            },
            {
                text: 'Maybe Later',
                style: 'cancel',
            },
            {
                text: 'Never Ask Again',
                style: 'destructive',
                onPress: async () => {
                    await saveRatingData({ ...data, hasRated: true });
                },
            },
        ]
    );
};
