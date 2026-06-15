import React, { useEffect } from 'react';
import { Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle, StyleProp, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, withRepeat, withSequence } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../theme/ThemeContext';

interface ButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
    loading?: boolean;
    pulse?: boolean; // NEW: Infinite pulse effect for primary FABs
    icon?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    textStyle?: StyleProp<TextStyle>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const Button: React.FC<ButtonProps> = ({
    title,
    onPress,
    variant = 'primary',
    size = 'medium',
    disabled = false,
    loading = false,
    pulse = false,
    icon,
    style,
    textStyle,
}) => {
    const { colors } = useTheme();
    const scale = useSharedValue(1);
    const opacity = useSharedValue(1);
    const pulseScale = useSharedValue(1);
    const pulseOpacity = useSharedValue(0.5);

    useEffect(() => {
        if (pulse && !disabled && !loading) {
            pulseScale.value = withRepeat(withTiming(1.15, { duration: 1500 }), -1, true);
            pulseOpacity.value = withRepeat(withSequence(withTiming(0, { duration: 1500 }), withTiming(0.5, { duration: 1500 })), -1, true);
        } else {
            pulseScale.value = 1;
            pulseOpacity.value = 0;
        }
    }, [pulse, disabled, loading]);

    const getBackgroundColor = () => {
        if (disabled) return colors.border;
        switch (variant) {
            case 'primary': return colors.primary;
            case 'secondary': return colors.card;
            case 'danger': return colors.danger;
            case 'ghost': return 'transparent';
            default: return colors.primary;
        }
    };

    const getTextColor = () => {
        if (disabled) return colors.textSecondary;
        switch (variant) {
            case 'primary':
            case 'danger': return '#FFFFFF';
            case 'secondary':
            case 'ghost': return colors.primary;
            default: return '#FFFFFF';
        }
    };

    const getPadding = () => {
        switch (size) {
            case 'small': return 8;
            case 'large': return 16;
            default: return 12; // medium
        }
    };

    const handlePressIn = () => {
        if (!disabled && !loading) {
            scale.value = withSpring(0.95, { stiffness: 400, damping: 20 });
            opacity.value = withTiming(0.8, { duration: 100 });
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
    };

    const handlePressOut = () => {
        if (!disabled && !loading) {
            scale.value = withSpring(1, { stiffness: 400, damping: 20 });
            opacity.value = withTiming(1, { duration: 150 });
        }
    };

    const handlePress = () => {
        if (!disabled && !loading) {
            onPress();
        }
    };

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
        opacity: opacity.value,
    }), [scale, opacity]);

    const pulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: pulseScale.value }],
        opacity: pulseOpacity.value,
    }), [pulseScale, pulseOpacity]);

    return (
        <View style={style}>
            {pulse && !disabled && (
                <Animated.View style={[
                    StyleSheet.absoluteFillObject,
                    styles.pulseLayer,
                    { backgroundColor: getBackgroundColor() },
                    pulseStyle
                ]} />
            )}
            <AnimatedPressable
                style={[
                    styles.button,
                    {
                        backgroundColor: getBackgroundColor(),
                        padding: getPadding(),
                        borderColor: variant === 'secondary' ? colors.border : 'transparent',
                        borderWidth: variant === 'secondary' ? 1 : 0,
                    },
                    animatedStyle,
                ]}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={handlePress}
                disabled={disabled || loading}
            >
                {loading ? (
                    <ActivityIndicator color={getTextColor()} />
                ) : (
                    <View style={styles.contentRow}>
                        {icon && <View style={styles.iconContainer}>{icon}</View>}
                        <Text style={[styles.text, { color: getTextColor() }, textStyle]}>
                            {title}
                        </Text>
                    </View>
                )}
            </AnimatedPressable>
        </View>
    );
};

const styles = StyleSheet.create({
    button: {
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
    },
    pulseLayer: {
        borderRadius: 12,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    contentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainer: {
        marginRight: 8,
    },
    text: {
        fontSize: 16,
        fontWeight: '700', // Made buttons slightly bolder for the premium feel
    },
});
