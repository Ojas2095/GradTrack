import AsyncStorage from '@react-native-async-storage/async-storage';

// Define core generic storage wrappers
export const saveData = async <T>(key: string, value: T): Promise<boolean> => {
    try {
        const jsonValue = JSON.stringify(value);
        await AsyncStorage.setItem(key, jsonValue);
        return true;
    } catch (e) {
        console.error(`Error saving data for key ${key}`, e);
        return false;
    }
};

export const loadData = async <T>(key: string): Promise<T | null> => {
    try {
        const jsonValue = await AsyncStorage.getItem(key);
        return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (e) {
        console.error(`Error loading data for key ${key}`, e);
        return null;
    }
};

export const clearData = async (key: string): Promise<boolean> => {
    try {
        await AsyncStorage.removeItem(key);
        return true;
    } catch (e) {
        console.error(`Error clearing data for key ${key}`, e);
        return false;
    }
}
