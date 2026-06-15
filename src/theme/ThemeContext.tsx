import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { Colors, AccentColor, getDarkColors, getLightColors } from './colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Theme = 'light' | 'dark';
type GradingScale = 'absolute' | 'relative';

interface ThemeContextData {
    theme: Theme;
    colors: Colors;
    toggleTheme: () => void;
    isDark: boolean;
    isPremium: boolean;
    setPremiumStatus: (status: boolean) => void;
    gradingScale: GradingScale;
    setGradingScale: (scale: GradingScale) => void;
    accentColor: AccentColor;
    setAccentColor: (color: AccentColor) => void;
}

const ThemeContext = createContext<ThemeContextData | undefined>(undefined);

const THEME_STORAGE_KEY = '@gradtrack_theme';
const PREMIUM_STORAGE_KEY = '@gradtrack_premium_status';
const GRADING_SCALE_KEY = '@gradtrack_grading_scale';
const ACCENT_COLOR_KEY = '@gradtrack_accent_color';

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const systemColorScheme = useColorScheme();
    const [theme, setTheme] = useState<Theme>('light'); // default light
    const [accentColor, setAccentColorState] = useState<AccentColor>('default');
    const [isPremium, setIsPremium] = useState<boolean>(false);
    const [gradingScale, setGradingScaleState] = useState<GradingScale>('absolute');
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        loadPreferences();
    }, []);

    const loadPreferences = async () => {
        try {
            const storedPremium = await AsyncStorage.getItem(PREMIUM_STORAGE_KEY);
            const premiumStatus = storedPremium === 'true';
            setIsPremium(premiumStatus);

            const storedScale = await AsyncStorage.getItem(GRADING_SCALE_KEY);
            if (storedScale === 'absolute' || storedScale === 'relative') {
                setGradingScaleState(storedScale);
            }

            const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
            if (storedTheme) {
                // Enforce premium lock on dark mode during load
                if (storedTheme === 'dark' && !premiumStatus) {
                    setTheme('light');
                } else {
                    setTheme(storedTheme as Theme);
                }
            } else {
                setTheme(systemColorScheme === 'dark' && premiumStatus ? 'dark' : 'light');
            }

            const storedAccent = await AsyncStorage.getItem(ACCENT_COLOR_KEY);
            if (storedAccent && premiumStatus) {
                // Only allow custom accents if they are premium
                setAccentColorState(storedAccent as AccentColor);
            } else {
                setAccentColorState('default');
            }
        } catch (e) {
            console.error('Failed to load theme preferences', e);
        } finally {
            setIsLoaded(true);
        }
    };

    const toggleTheme = async () => {
        if (theme === 'light') {
            if (!isPremium) {
                // If not premium, they cannot toggle to dark.
                // In a real app we'd show a modal here or throw to be handled by UI
                return;
            }
            setTheme('dark');
            await AsyncStorage.setItem(THEME_STORAGE_KEY, 'dark');
        } else {
            setTheme('light');
            await AsyncStorage.setItem(THEME_STORAGE_KEY, 'light');
        }
    };

    const setPremiumStatus = async (status: boolean) => {
        setIsPremium(status);
        await AsyncStorage.setItem(PREMIUM_STORAGE_KEY, status ? 'true' : 'false');
        // If premium is revoked and they are on dark mode, revert to light
        if (!status && theme === 'dark') {
            setTheme('light');
            await AsyncStorage.setItem(THEME_STORAGE_KEY, 'light');
        }
    };

    const setGradingScale = async (scale: GradingScale) => {
        setGradingScaleState(scale);
        await AsyncStorage.setItem(GRADING_SCALE_KEY, scale);
    };

    const setAccentColor = async (color: AccentColor) => {
        if (!isPremium && color !== 'default') {
            return; // Only premium users can change accent
        }
        setAccentColorState(color);
        await AsyncStorage.setItem(ACCENT_COLOR_KEY, color);
    };

    if (!isLoaded) {
        return null; // Or a splash screen
    }

    const colors = theme === 'dark' ? getDarkColors(accentColor) : getLightColors(accentColor);

    return (
        <ThemeContext.Provider value={{
            theme,
            colors,
            toggleTheme,
            isDark: theme === 'dark',
            isPremium,
            setPremiumStatus,
            gradingScale,
            setGradingScale,
            accentColor,
            setAccentColor
        }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
