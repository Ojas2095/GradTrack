import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { typography } from '../../theme/typography';
import { useTheme } from '../../theme/ThemeContext';
import { getAuth, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../services/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';

export const SignUpScreen = ({ navigation }: any) => {
    const { colors } = useTheme();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [referralCode, setReferralCode] = useState('');
    const [loading, setLoading] = useState(false);

    const generateReferralCode = () => {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    };

    const handleSignup = async () => {
        if (!name || !email || !password) {
            Alert.alert("Error", "Please fill in all required fields.");
            return;
        }

        setLoading(true);
        try {
            // 1. Check if referral code is valid (if provided)
            let referredByUid = null;
            if (referralCode.trim()) {
                const usersRef = collection(db, 'users');
                const q = query(usersRef, where('myReferralCode', '==', referralCode.trim()));
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    Alert.alert("Invalid Code", "The referral code you entered does not exist.");
                    setLoading(false);
                    return;
                }
                referredByUid = querySnapshot.docs[0].id;
            }

            // 2. Create Auth Account
            const auth = getAuth();
            const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
            const user = userCredential.user;

            await updateProfile(user, { displayName: name });

            // 3. Create User Document in Firestore
            const myCode = generateReferralCode();
            await setDoc(doc(db, 'users', user.uid), {
                name,
                email: email.trim(),
                myReferralCode: myCode,
                referredBy: referredByUid, // null if no code used
                hasStartedPremium: false,
                xp: 0,
                createdAt: new Date().toISOString()
            });

            // If they used a code, we can optionally reward the referrer immediately here,
            // or reward them when the new user buys premium. For now, we just link them.

        } catch (error: any) {
            Alert.alert("Signup Failed", error.message);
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

                    <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Join the elite club of prepared grads.</Text>

                    <View style={styles.form}>
                        <Input
                            label="Full Name *"
                            placeholder="John Doe"
                            value={name}
                            onChangeText={setName}
                            autoCapitalize="words"
                        />
                        <Input
                            label="Email Address *"
                            placeholder="you@college.edu"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                        <Input
                            label="Password *"
                            placeholder="********"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={true}
                        />
                        <Input
                            label="Referral Code (Optional)"
                            placeholder="E.g. DEV123"
                            value={referralCode}
                            onChangeText={setReferralCode}
                            autoCapitalize="characters"
                        />
                        {referralCode.length > 0 && (
                            <Text style={[styles.hint, { color: colors.success }]}>
                                You will get 20% off Premium if this code is valid!
                            </Text>
                        )}
                    </View>

                    <Button
                        title="Sign Up"
                        onPress={handleSignup}
                        size="large"
                        style={styles.submitBtn}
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
        marginBottom: 32,
    },
    form: {
        marginBottom: 24,
    },
    hint: {
        fontSize: 12,
        fontFamily: typography.fontFamily.medium,
        marginTop: -8,
        marginBottom: 16,
        marginLeft: 4,
    },
    submitBtn: {
        marginTop: 16,
    }
});
