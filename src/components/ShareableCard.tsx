import React, { useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Share, Platform, Alert } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import Animated, { FadeIn } from 'react-native-reanimated';

interface ShareableCardProps {
    children: React.ReactNode;
    title?: string;
    style?: any;
}

export const ShareableCard = ({ children, title = "Share Status", style }: ShareableCardProps) => {
    const { colors } = useTheme();
    const viewRef = useRef<ViewShot>(null);
    const [isSharing, setIsSharing] = useState(false);

    const handleShare = async () => {
        try {
            setIsSharing(true);

            // Wait a tick for UI to update if needed
            await new Promise(resolve => setTimeout(resolve, 100));

            if (viewRef.current && viewRef.current.capture) {
                const uri = await viewRef.current.capture();

                if (await Sharing.isAvailableAsync()) {
                    await Sharing.shareAsync(uri, {
                        dialogTitle: 'Share your GradTrack status!',
                        mimeType: 'image/png',
                    });
                } else {
                    Alert.alert("Sharing not available", "Sharing is not supported on this device.");
                }
            }
        } catch (error) {
            console.error('Failed to share view:', error);
            Alert.alert("Error", "Failed to generate shareable image.");
        } finally {
            setIsSharing(false);
        }
    };

    return (
        <View style={[styles.container, style]}>
            <ViewShot ref={viewRef} options={{ format: 'png', quality: 1.0 }} style={styles.viewShotContainer}>
                {/* The content to be captured */}
                <View style={[styles.captureContent, { backgroundColor: colors.background }]}>
                    {children}

                    {/* Watermark only visible during capture or inside the wrapper */}
                    <View style={styles.watermark}>
                        <Ionicons name="rocket" size={12} color={colors.textSecondary} />
                        <Text style={[styles.watermarkText, { color: colors.textSecondary }]}>gradtrack app</Text>
                    </View>
                </View>
            </ViewShot>

            <TouchableOpacity
                style={[styles.shareButton, { backgroundColor: colors.primary + '20' }]}
                onPress={handleShare}
                disabled={isSharing}
            >
                <Ionicons name="logo-instagram" size={18} color={colors.primary} />
                <Text style={[styles.shareButtonText, { color: colors.primary }]}>
                    {isSharing ? "Generating..." : "Share to Story"}
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    viewShotContainer: {
        borderRadius: 24,
        overflow: 'hidden',
    },
    captureContent: {
        padding: 4, // Slight padding around the inner card
        alignItems: 'center',
        justifyContent: 'center',
    },
    watermark: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        marginBottom: 4,
        opacity: 0.6,
    },
    watermarkText: {
        fontSize: 12,
        fontWeight: 'bold',
        marginLeft: 4,
        letterSpacing: 1,
    },
    shareButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 16,
        marginTop: 12,
        marginHorizontal: 16,
    },
    shareButtonText: {
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 14,
    },
});
