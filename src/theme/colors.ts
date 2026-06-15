export type AccentColor = 'default' | 'hacker' | 'sunset' | 'ocean';

export const ACCENT_COLORS = {
    default: {
        light: '#4F46E5', // Indigo
        dark: '#8B5CF6',  // Purple
    },
    hacker: {
        light: '#10B981', // Emerald
        dark: '#34D399',  // Spring Green
    },
    sunset: {
        light: '#EA580C', // Orange
        dark: '#F97316',  // Bright Orange
    },
    ocean: {
        light: '#0284C7', // Light Blue
        dark: '#38BDF8',  // Sky Blue
    }
};

export const getLightColors = (accent: AccentColor = 'default') => ({
    background: '#F8F9FA',
    card: 'rgba(255, 255, 255, 0.7)',
    text: '#111827',
    textSecondary: '#6B7280',
    primary: ACCENT_COLORS[accent].light,
    primaryHover: ACCENT_COLORS[accent].dark, // Usually secondary shade, re-using dark
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    border: 'rgba(229, 231, 235, 0.5)',
    inputBackground: 'rgba(243, 244, 246, 0.8)',
    gradientStart: '#E0E7FF',
    gradientEnd: '#F3E8FF',
});

export const getDarkColors = (accent: AccentColor = 'default') => ({
    background: '#030712',
    card: 'rgba(31, 41, 55, 0.6)',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    primary: ACCENT_COLORS[accent].dark,
    primaryHover: ACCENT_COLORS[accent].light,
    success: '#34D399',
    warning: '#FBBF24',
    danger: '#F87171',
    border: 'rgba(55, 65, 81, 0.5)',
    inputBackground: 'rgba(17, 24, 39, 0.8)',
    gradientStart: '#1E1B4B',
    gradientEnd: '#312E81',
});

// Fallbacks to avoid breaking existing imports before context connects
export const lightColors = getLightColors('default');
export const darkColors = getDarkColors('default');

export type Colors = ReturnType<typeof getLightColors>;
