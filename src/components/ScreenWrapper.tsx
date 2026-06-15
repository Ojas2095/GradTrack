import React, { ReactNode, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, ViewStyle, StyleProp, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, withSequence } from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

let BannerAd: any = null;
let BannerAdSize: any = null;
let BANNER_UNIT = '';
if (Platform.OS !== 'web') {
    const Ads = require('react-native-google-mobile-ads');
    BannerAd = Ads.BannerAd;
    BannerAdSize = Ads.BannerAdSize;
    BANNER_UNIT = __DEV__ ? Ads.TestIds.BANNER : 'ca-app-pub-7777551540122438~3822122363';
}

interface ScreenWrapperProps {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    noPadding?: boolean;
    showAd?: boolean;
}

export const ScreenWrapper: React.FC<ScreenWrapperProps> = ({ children, style, noPadding = false, showAd = true }) => {
    const { colors, isDark, isPremium } = useTheme();

    // Breathing animation values
    const moveX1 = useSharedValue(0);
    const moveY1 = useSharedValue(0);
    const moveX2 = useSharedValue(0);
    const moveY2 = useSharedValue(0);

    useEffect(() => {
        // Slow floating animation for top-left blob
        moveX1.value = withRepeat(withSequence(withTiming(30, { duration: 5000, easing: Easing.inOut(Easing.ease) }), withTiming(-20, { duration: 6000, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.ease) })), -1, true);
        moveY1.value = withRepeat(withSequence(withTiming(40, { duration: 6000, easing: Easing.inOut(Easing.ease) }), withTiming(-10, { duration: 5000, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 4500, easing: Easing.inOut(Easing.ease) })), -1, true);

        // Slow floating animation for bottom-right blob
        moveX2.value = withRepeat(withSequence(withTiming(-40, { duration: 5500, easing: Easing.inOut(Easing.ease) }), withTiming(20, { duration: 6500, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 4500, easing: Easing.inOut(Easing.ease) })), -1, true);
        moveY2.value = withRepeat(withSequence(withTiming(-30, { duration: 6500, easing: Easing.inOut(Easing.ease) }), withTiming(10, { duration: 5500, easing: Easing.inOut(Easing.ease) }), withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.ease) })), -1, true);
    }, []);

    const animatedStyle1 = useAnimatedStyle(() => ({ transform: [{ translateX: moveX1.value }, { translateY: moveY1.value }] }), [moveX1, moveY1]);
    const animatedStyle2 = useAnimatedStyle(() => ({ transform: [{ translateX: moveX2.value }, { translateY: moveY2.value }] }), [moveX2, moveY2]);

    return (
        <View style={styles.outerContainer}>
            <LinearGradient
                colors={[colors.gradientStart, colors.background, colors.gradientEnd]}
                locations={[0, 0.4, 1]}
                style={StyleSheet.absoluteFillObject}
            />
            {/* Ambient Animated Blobs */}
            <Animated.View style={[
                styles.blob,
                { top: -height * 0.1, left: -width * 0.2, backgroundColor: colors.primary, opacity: isDark ? 0.3 : 0.15 },
                animatedStyle1
            ]} />
            <Animated.View style={[
                styles.blob,
                { bottom: -height * 0.1, right: -width * 0.2, backgroundColor: colors.gradientEnd, opacity: isDark ? 0.3 : 0.15 },
                animatedStyle2
            ]} />

            <SafeAreaView style={styles.safeArea}>
                <StatusBar
                    barStyle={'light-content'} // Modern gradient looks best with light content status bar
                    backgroundColor="transparent"
                    translucent
                />
                <View style={[
                    styles.container,
                    !noPadding && styles.padding,
                    style
                ]}>
                    {children}
                </View>
                {showAd && !isPremium && Platform.OS !== 'web' && BannerAd && (
                    <View style={styles.adContainer}>
                        <BannerAd
                            unitId={BANNER_UNIT}
                            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
                            requestOptions={{
                                requestNonPersonalizedAdsOnly: true,
                            }}
                        />
                    </View>
                )}
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    outerContainer: {
        flex: 1,
        backgroundColor: '#000',
    },
    blob: {
        position: 'absolute',
        width: width * 0.7,
        height: width * 0.7,
        borderRadius: width * 0.35,
        filter: 'blur(50px)', // Web/Newer React Native support
        // Note: Real heavy blurring on RN Android views is tough without native 
        // extensions, but overlaying it under the main content achieves the vibe.
    },
    safeArea: {
        flex: 1,
        paddingTop: StatusBar.currentHeight,
        zIndex: 1, // Keep content above blobs
    },
    container: {
        flex: 1,
    },
    padding: {
        paddingHorizontal: 16,
    },
    adContainer: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        // Optional subtle background to separate ad from content
        backgroundColor: 'rgba(0,0,0,0.02)',
    }
});
