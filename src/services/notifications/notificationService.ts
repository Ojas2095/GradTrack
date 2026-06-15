import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Configure how notifications are handled when the app is foregrounded
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export const requestNotificationPermissions = async () => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        return false;
    }

    if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#6C63FF',
        });
    }

    return true;
};

export const scheduleReminder = async (title: string, body: string, seconds: number, id?: string) => {
    // Use id for specific reminders so they can be canceled/replaced
    const identifier = await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            sound: true,
            data: { id },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
        } as Notifications.TimeIntervalTriggerInput,
    });
    return identifier;
};

export const scheduleDailyReminder = async (title: string, body: string, hour: number, minute: number, id: string) => {
    // Cancel previous one with same ID to avoid duplicates
    await cancelNotification(id);

    const identifier = await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            sound: true,
            data: { id },
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            hour,
            minute,
            repeats: true,
        } as Notifications.CalendarTriggerInput,
    });

    // Save to list of active reminders
    await saveReminderMetadata(id, { title, body, hour, minute, identifier });
    return identifier;
};

export const cancelNotification = async (id: string) => {
    const reminders = await getStoredReminders();
    if (reminders[id]) {
        await Notifications.cancelScheduledNotificationAsync(reminders[id].identifier);
        delete reminders[id];
        await AsyncStorage.setItem('@gradtrack_reminders_metadata', JSON.stringify(reminders));
    }
};

const saveReminderMetadata = async (id: string, metadata: any) => {
    const reminders = await getStoredReminders();
    reminders[id] = metadata;
    await AsyncStorage.setItem('@gradtrack_reminders_metadata', JSON.stringify(reminders));
};

const getStoredReminders = async () => {
    const data = await AsyncStorage.getItem('@gradtrack_reminders_metadata');
    return data ? JSON.parse(data) : {};
};

export const setupDefaultReminders = async () => {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    const reminders = await getStoredReminders();

    // 1. Daily Attendance Check (6 PM)
    if (!reminders['daily_attendance']) {
        await scheduleDailyReminder(
            "Attendance Check! 🗓️",
            "Don't forget to mark your attendance for today's classes.",
            18, 0,
            'daily_attendance'
        );
    }

    // 2. Daily DSA Reminder (10 AM)
    if (!reminders['daily_dsa']) {
        await scheduleDailyReminder(
            "DSA Grind Time 💻",
            "Time for your daily Leetcode/DSA practice. Keep cooking!",
            10, 0,
            'daily_dsa'
        );
    }
};

/**
 * Sends an instant notification for milestone achievements.
 * Used when a user earns a new badge or levels up.
 */
export const sendMilestoneNotification = async (title: string, body: string) => {
    if (Platform.OS === 'web') return; // Not supported on web
    try {
        const { status } = await Notifications.getPermissionsAsync();
        if (status !== 'granted') return;

        await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                sound: true,
            },
            trigger: { seconds: 1, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL },
        });
    } catch (e) {
        console.warn('Failed to send milestone notification:', e);
    }
};
