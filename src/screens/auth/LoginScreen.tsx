import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { typography } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeContext';
import { getAuth, signInWithEmailAndPassword, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

// 🚨 ACTION REQUIRED: Replace with your Firebase Web Client ID
GoogleSignin.configure({
    webClientId: '927241740205-343sh34bc3j8f29ls6h79p7qf6dlqbsk.apps.googleusercontent.com',
});

export const LoginScreen = ({ navigation }: any) => {
    const { colors } = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Error", "Please fill in all fields.");
            return;
        }

        setLoading(true);
        try {
            const auth = getAuth();
            await signInWithEmailAndPassword(auth, email.trim(), password);
            // Navigation to Main App is handled via AuthStateListener in AppNavigator
        } catch (error: any) {
            Alert.alert("Login Failed", error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setLoading(true);
        try {
            await GoogleSignin.hasPlayServices();
            const { data } = await GoogleSignin.signIn();
            const idToken = data?.idToken;
            if (!idToken) {
                throw new Error("No ID token found!");
            }
            const googleCredential = GoogleAuthProvider.credential(idToken);
            const auth = getAuth();
            await signInWithCredential(auth, googleCredential);
        } catch (error: any) {
            Alert.alert("Google Sign-In Failed", error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScreenWrapper>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={28} color={colors.text} />
                    </TouchableOpacity>

                    <Text style={[styles.title, { color: colors.text }]}>Welcome Back</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Log in to sync your trackers.</Text>

                    <View style={styles.form}>
                        <Input
                            label="Email Address"
                            placeholder="you@college.edu"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                        <Input
                            label="Password"
                            placeholder="********"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={true}
                        />
                    </View>

                    <Button
                        title="Log In"
                        onPress={handleLogin}
                        size="large"
                        style={styles.submitBtn}
                        disabled={loading}
                    />

                    <View style={styles.dividerContainer}>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <Text style={[styles.dividerText, { color: colors.textSecondary }]}>OR</Text>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                    </View>

                    <Button
                        title="Sign In with Google"
                        onPress={handleGoogleSignIn}
                        size="large"
                        variant="secondary"
                        style={styles.googleBtn}
                        disabled={loading}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: 24,
    },
    backBtn: {
        marginTop: 16,
        marginBottom: 32,
        alignSelf: 'flex-start'
    },
    title: {
        fontSize: 32,
        fontFamily: typography.fontFamily.bold,
    },
    subtitle: {
        fontSize: 16,
        fontFamily: typography.fontFamily.medium,
        marginTop: 8,
        marginBottom: 40,
    },
    form: {
        marginBottom: 24,
    },
    submitBtn: {
        marginTop: 16,
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    divider: {
        flex: 1,
        height: 1,
    },
    dividerText: {
        marginHorizontal: 16,
        fontFamily: typography.fontFamily.medium,
    },
    googleBtn: {
        marginBottom: 24,
    }
});
