import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Button } from '../../components/Button';
import { typography } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeContext';
import LottieView from 'lottie-react-native';
import { Platform } from 'react-native';

const onboardingLottie = Platform.OS !== 'web' ? require('./onboarding.json') : null;

export const LandingScreen = ({ navigation }: any) => {
    const { colors } = useTheme();

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                {Platform.OS !== 'web' && (
                    <LottieView
                        source={onboardingLottie}
                        autoPlay
                        loop
                        style={styles.animation}
                    />
                )}
                {Platform.OS === 'web' && (
                    <View style={[styles.animation, { backgroundColor: colors.border, borderRadius: 20, justifyContent: 'center', alignItems: 'center' }]}>
                        <Text style={{ color: colors.textSecondary }}>GradTrack Premium Experience</Text>
                    </View>
                )}

                <View style={styles.textContainer}>
                    <Text style={[styles.title, { color: colors.text }]}>GradTrack</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        Track your degree. Get placed. Own your career.
                    </Text>
                </View>

                <View style={styles.buttonContainer}>
                    <Button
                        title="Create an Account"
                        onPress={() => navigation.navigate('SignUp')}
                        size="large"
                        pulse
                    />
                    <Button
                        title="I already have an account"
                        onPress={() => navigation.navigate('Login')}
                        variant="secondary"
                        style={styles.loginBtn}
                    />
                </View>
            </View>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 24,
    },
    animation: {
        width: '100%',
        height: 300,
        alignSelf: 'center',
    },
    textContainer: {
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 40,
    },
    title: {
        fontSize: 36,
        fontFamily: typography.fontFamily.bold,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 18,
        fontFamily: typography.fontFamily.medium,
        textAlign: 'center',
        marginTop: 12,
        paddingHorizontal: 20,
        lineHeight: 24,
    },
    buttonContainer: {
        width: '100%',
    },
    loginBtn: {
        marginTop: 16,
    }
});
