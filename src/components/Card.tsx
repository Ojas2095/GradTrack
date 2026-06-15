import React from 'react';
import { StyleSheet, ViewStyle, StyleProp, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/ThemeContext';

interface CardProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    intensity?: number;
}

export const Card: React.FC<CardProps> = ({ children, style, intensity = 50 }) => {
    const { colors, theme } = useTheme();

    // Delicate frosted glass border
    const borderColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.5)';

    return (
        <View style={[styles.shadowContainer, style]}>
            <BlurView
                intensity={theme === 'dark' ? intensity + 30 : intensity}
                tint={theme === 'dark' ? 'dark' : 'light'}
                style={[
                    styles.card,
                    {
                        backgroundColor: colors.card,
                        borderColor: borderColor,
                    },
                ]}
            >
                {children}
            </BlurView>
        </View>
    );
};

const styles = StyleSheet.create({
    shadowContainer: {
        marginVertical: 8,
        borderRadius: 20,
        // Adding subtle drop shadow for depth
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    card: {
        borderRadius: 20,
        padding: 16,
        borderWidth: 1, // Delicate border line
        overflow: 'hidden',
    },
});
