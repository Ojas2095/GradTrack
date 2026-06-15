import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, Alert, ActivityIndicator, TouchableOpacity, KeyboardAvoidingView, Platform, Share } from 'react-native';
let RazorpayCheckout: any = null;
if (Platform.OS !== 'web') {
    RazorpayCheckout = require('react-native-razorpay').default;
}
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, auth, fetchFromCloud, syncToCloud } from '../../services/firebaseConfig';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { ScreenWrapper } from '../../components/ScreenWrapper';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { useTheme } from '../../theme/ThemeContext';
import { AccentColor, ACCENT_COLORS } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import { calculateTargetSGPA } from '../../utils/calculations';
import { setupDefaultReminders, cancelNotification } from '../../services/notifications/notificationService';


export const SettingsScreen = () => {
    const {
        colors,
        theme,
        toggleTheme,
        isPremium,
        setPremiumStatus,
        gradingScale,
        setGradingScale,
        accentColor,
        setAccentColor
    } = useTheme();

    // Target Planner State
    const [currentCgpa, setCurrentCgpa] = useState('');
    const [completedCredits, setCompletedCredits] = useState('');
    const [targetCgpa, setTargetCgpa] = useState('');
    const [upcomingCredits, setUpcomingCredits] = useState('');
    const [requiredSgpa, setRequiredSgpa] = useState<number | null>(null);

    // Cloud Sync State
    const [isSyncing, setIsSyncing] = useState(false);

    // Auth & Referral State
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [myReferralCode, setMyReferralCode] = useState<string>('');
    const [hasDiscount, setHasDiscount] = useState<boolean>(false);

    // Notifications state
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);


    React.useEffect(() => {
        const fetchUserData = async () => {
            const currentUser = auth.currentUser;
            if (currentUser) {
                setUserEmail(currentUser.email);
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    setMyReferralCode(data.myReferralCode || '');
                    setHasDiscount(!!data.referredBy);
                }
            }
        };
        fetchUserData();

        // Check for notification settings and setup defaults
        const checkNotifications = async () => {
            const stored = await AsyncStorage.getItem('@gradtrack_notifications_enabled');
            if (stored !== null) {
                setNotificationsEnabled(JSON.parse(stored));
            } else {
                // First time setup
                await setupDefaultReminders();
                await AsyncStorage.setItem('@gradtrack_notifications_enabled', 'true');
            }
        };
        checkNotifications();
    }, []);


    const handleLogout = async () => {
        Alert.alert('Log Out', 'Are you sure you want to log out?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Log Out',
                style: 'destructive',
                onPress: async () => {
                    await signOut(auth);
                }
            },
        ]);
    };

    const handleShareReferral = async () => {
        if (!myReferralCode) return;
        const message = [
            `🎓 Hey! I've been using GradTrack to track my placements, internships, CGPA & DSA prep — all in one place.`,
            ``,
            `It's been a total game-changer for my campus placement journey. 🚀`,
            ``,
            `Use my referral code 👇`,
            ``,
            `  ✨ ${myReferralCode} ✨`,
            ``,
            `...when signing up to grab 20% OFF GradTrack Premium (₹399 instead of ₹499 — lifetime access).`,
            ``,
            `Don't miss your dream company offer. Start tracking today! 💼`,
        ].join('\n');
        try {
            await Share.share({
                message,
                title: 'Join me on GradTrack 🎓',
            });
        } catch (error) {
            console.log("Error sharing:", error);
        }
    };

    const handlePremiumToggle = () => {
        if (isPremium) {
            Alert.alert('Revoke Premium', 'Are you sure you want to disable premium features for testing?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Revoke', style: 'destructive', onPress: () => setPremiumStatus(false) },
            ]);
        } else {
            if (Platform.OS === 'web') {
                Alert.alert('Payment', 'Payment is only available on the Android app.');
                return;
            }
            const finalAmount = hasDiscount ? '39900' : '49900';
            const displayPrice = hasDiscount ? '₹399 (20% Off Applied!)' : '₹499';

            Alert.alert('Unlock Premium', `Get lifetime access to GradTrack Pro for ${displayPrice}.`, [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Proceed to Pay',
                    onPress: () => {
                        const options = {
                            description: 'Lifetime Access to GradTrack Premium',
                            image: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png',
                            currency: 'INR',
                            key: 'rzp_test_SMp2jcP6p6Rvak', // User's Test Key
                            amount: finalAmount,
                            name: 'GradTrack Pro',
                            theme: { color: colors.primary },
                            prefill: {
                                email: userEmail || ''
                            }
                        };

                        RazorpayCheckout.open(options).then(async (data: any) => {
                            Alert.alert('Payment Successful!', `Payment ID: ${data.razorpay_payment_id}`);
                            setPremiumStatus(true);
                            // Also update cloud profile
                            if (auth.currentUser) {
                                await updateDoc(doc(db, 'users', auth.currentUser.uid), {
                                    hasStartedPremium: true
                                });
                            }
                        }).catch((error: any) => {
                            Alert.alert('Payment Failed', `Code: ${error.code} | Description: ${error.description}`);
                        });
                    }
                }
            ]);
        }
    };

    const handleNotificationToggle = async (value: boolean) => {
        setNotificationsEnabled(value);
        await AsyncStorage.setItem('@gradtrack_notifications_enabled', JSON.stringify(value));

        if (value) {
            await setupDefaultReminders();
            Alert.alert("Notifications Active", "Default reminders for attendance and DSA practice have been restored.");
        } else {
            // Cancel specific identifiers
            await cancelNotification('daily_attendance');
            await cancelNotification('daily_dsa');
            Alert.alert("Notifications Paused", "You will no longer receive daily tracking reminders.");
        }
    };

    const handleExportPDF = async () => {
        if (!isPremium) {
            Alert.alert('Premium Required', 'Unlock Premium to export your tracker data to a polished PDF resume.');
            return;
        }

        try {
            const placementsData = await AsyncStorage.getItem('@gradtrack_placement_applications');
            const internshipsData = await AsyncStorage.getItem('@gradtrack_internships');
            const placements = placementsData ? JSON.parse(placementsData) : [];
            const internships = internshipsData ? JSON.parse(internshipsData) : [];

            // Generate HTML List Items
            const placementsHtml = placements.map((p: any) => `
                <div class="item">
                    <h3>${p.company} - ${p.role}</h3>
                    <p><strong>Status:</strong> ${p.status} | <strong>CTC:</strong> ${p.ctc || 'N/A'}</p>
                    <p><strong>Skills:</strong> ${p.skills?.join(', ') || 'None listed'}</p>
                </div>
            `).join('');

            const internshipsHtml = internships.map((i: any) => `
                <div class="item">
                    <h3>${i.company}</h3>
                    <p><strong>Status:</strong> ${i.status} | <strong>Duration:</strong> ${i.duration} | <strong>Stipend:</strong> ${i.stipend || 'Unpaid'}</p>
                    <p><strong>Skills:</strong> ${i.skills?.join(', ') || 'None listed'}</p>
                </div>
            `).join('');

            const htmlContent = `
                <html>
                <head>
                    <style>
                        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #333; }
                        h1 { color: #6C63FF; text-align: center; border-bottom: 2px solid #6C63FF; padding-bottom: 10px; }
                        h2 { color: #444; margin-top: 30px; }
                        .item { border-left: 3px solid #6C63FF; padding-left: 15px; margin-bottom: 20px; }
                        .item h3 { margin: 0 0 5px 0; color: #111; }
                        .item p { margin: 0 0 5px 0; font-size: 14px; }
                    </style>
                </head>
                <body>
                    <h1>GradTrack Resume & Placement History</h1>
                    
                    <h2>Job Applications & Track Record</h2>
                    ${placementsHtml || '<p>No placement applications tracked yet.</p>'}
                    
                    <h2>Internships</h2>
                    ${internshipsHtml || '<p>No internships tracked yet.</p>'}
                    
                    <p style="margin-top: 50px; text-align: center; font-size: 12px; color: #888;">Generated strictly via GradTrack Premium App</p>
                </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({ html: htmlContent });
            await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
        } catch (error) {
            Alert.alert('Error', 'Failed to generate the PDF resume.');
        }
    };

    const handleCalculateTarget = () => {
        const cc = parseFloat(currentCgpa);
        const completed = parseFloat(completedCredits);
        const target = parseFloat(targetCgpa);
        const upcoming = parseFloat(upcomingCredits);

        if (isNaN(cc) || isNaN(completed) || isNaN(target) || isNaN(upcoming) || upcoming <= 0) {
            Alert.alert('Invalid Input', 'Please enter valid numerical values for all fields.');
            return;
        }

        const required = calculateTargetSGPA(cc, completed, target, upcoming);
        setRequiredSgpa(required);
    };

    const handleBackup = async () => {
        if (!isPremium) {
            Alert.alert('Premium Required', 'Cloud Sync is a premium feature.');
            return;
        }
        setIsSyncing(true);
        try {
            const keys = await AsyncStorage.getAllKeys();
            if (keys.length === 0) {
                Alert.alert('No Data', 'You have no local data to backup.');
                setIsSyncing(false);
                return;
            }
            const dataPairs = await AsyncStorage.multiGet(keys);
            const dataBlob = Object.fromEntries(dataPairs);

            const currentUser = auth.currentUser;
            if (!currentUser) {
                Alert.alert('Not Logged In', 'Please log in to sync data.');
                setIsSyncing(false);
                return;
            }

            const success = await syncToCloud(currentUser.uid, dataBlob);

            if (success) {
                Alert.alert('Success', 'Your local database was securely backed up to the cloud.');
            } else {
                throw new Error("Sync Failed");
            }
        } catch (e) {
            Alert.alert('Backup Failed', 'Could not reach Firebase servers.');
        } finally {
            setIsSyncing(false);
        }
    };

    const handleRestore = async () => {
        if (!isPremium) {
            Alert.alert('Premium Required', 'Cloud Sync is a premium feature.');
            return;
        }
        setIsSyncing(true);
        try {
            const currentUser = auth.currentUser;
            if (!currentUser) {
                Alert.alert('Not Logged In', 'Please log in to restore data.');
                setIsSyncing(false);
                return;
            }
            const remoteBlob = await fetchFromCloud(currentUser.uid);
            if (remoteBlob) {
                const pairs: [string, string][] = Object.entries(remoteBlob);
                await AsyncStorage.multiSet(pairs);
                Alert.alert('Restored!', 'Your trackers have been synced from the cloud. Please restart the app.');
            } else {
                Alert.alert('No Backup Found', 'There is no cloud backup associated with your account.');
            }
        } catch (e) {
            Alert.alert('Restore Failed', 'Could not reach Firebase servers.');
        } finally {
            setIsSyncing(false);
        }
    };

    return (
        <ScreenWrapper>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Profile & Account</Text>
                    <Card style={[styles.card, { marginBottom: 24 }]}>
                        <View style={styles.profileHeader}>
                            <View style={[styles.avatarBox, { backgroundColor: colors.primary + '20' }]}>
                                <Ionicons name="person" size={32} color={colors.primary} />
                            </View>
                            <View style={styles.profileInfo}>
                                <Text style={[styles.emailText, { color: colors.text }]}>{userEmail || 'Loading...'}</Text>
                                <Text style={[styles.statusText, { color: isPremium ? colors.success : colors.warning }]}>
                                    {isPremium ? 'GradTrack Pro Member' : 'Basic Tier'}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.referralBox}>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.subText, { color: colors.textSecondary }]}>My Referral Code</Text>
                                <Text style={[styles.referralCodeText, { color: colors.text }]}>{myReferralCode || '...'}</Text>
                            </View>
                            <Button title="Share Code" size="small" onPress={handleShareReferral} />
                        </View>
                        <Text style={[styles.referralHint, { color: colors.primary }]}>
                            Friends get 20% off Premium when they use your code!
                        </Text>

                        <Button title="Log Out" onPress={handleLogout} variant="danger" style={{ marginTop: 16 }} />
                    </Card>

                    <Text style={[styles.sectionTitle, { color: colors.text }]}>App Settings</Text>

                    <Card style={styles.card}>
                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="moon-outline" size={24} color={colors.text} />
                                <Text style={[styles.rowText, { color: colors.text }]}>Dark Mode</Text>
                            </View>
                            <Switch
                                value={theme === 'dark'}
                                onValueChange={() => {
                                    if (!isPremium && theme === 'light') {
                                        Alert.alert('Premium Required', 'Dark mode is a premium feature.');
                                    } else {
                                        toggleTheme();
                                    }
                                }}
                                trackColor={{ false: colors.border, true: colors.primary }}
                                thumbColor={'#fff'}
                            />
                        </View>
                        {!isPremium && <Text style={[styles.premiumHint, { color: colors.warning }]}>* Requires Premium</Text>}

                        {/* Elite Themes Section */}
                        <View style={styles.themesSection}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="color-palette-outline" size={24} color={colors.text} />
                                <Text style={[styles.rowText, { color: colors.text }]}>Elite Themes</Text>
                            </View>
                            <View style={styles.colorPalette}>
                                {(Object.keys(ACCENT_COLORS) as AccentColor[]).map((key) => {
                                    const isSelected = accentColor === key;
                                    const baseColor = theme === 'dark' ? ACCENT_COLORS[key].dark : ACCENT_COLORS[key].light;

                                    return (
                                        <TouchableOpacity
                                            key={key}
                                            style={[
                                                styles.colorCircle,
                                                { backgroundColor: baseColor },
                                                isSelected && styles.colorCircleSelected,
                                                isSelected && { borderColor: colors.text }
                                            ]}
                                            onPress={() => {
                                                if (!isPremium && key !== 'default') {
                                                    Alert.alert('Premium Required', 'Unlock Premium to access Elite Theme colors!');
                                                } else {
                                                    setAccentColor(key);
                                                }
                                            }}
                                            activeOpacity={0.8}
                                        >
                                            {isSelected && <Ionicons name="checkmark" size={16} color="#FFF" />}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                            {!isPremium && <Text style={[styles.premiumHint, { color: colors.warning }]}>* Requires Premium</Text>}
                        </View>

                        <View style={[styles.divider, { marginVertical: 12, opacity: 0.3 }]} />

                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="notifications-outline" size={24} color={colors.text} />
                                <Text style={[styles.rowText, { color: colors.text }]}>Smart Reminders</Text>
                            </View>
                            <Switch
                                value={notificationsEnabled}
                                onValueChange={handleNotificationToggle}
                                trackColor={{ false: colors.border, true: colors.primary }}
                                thumbColor={'#fff'}
                            />
                        </View>
                    </Card>


                    <Card style={styles.card}>
                        <Text style={[styles.subText, { color: colors.textSecondary, marginBottom: 12 }]}>Academic Preferences</Text>
                        <Select
                            label="Grading Scale"
                            value={gradingScale}
                            options={[
                                { label: 'Absolute (Standard)', value: 'absolute' },
                                { label: 'Relative (Percentile)', value: 'relative' }
                            ]}
                            onSelect={(val) => setGradingScale(val as 'absolute' | 'relative')}
                        />
                    </Card>

                    <Card style={styles.card}>
                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="document-text-outline" size={24} color={colors.text} />
                                <Text style={[styles.rowText, { color: colors.text }]}>Export Trackers to PDF</Text>
                            </View>
                            <Button title="Export" size="small" onPress={handleExportPDF} />
                        </View>
                        {!isPremium && <Text style={[styles.premiumHint, { color: colors.warning }]}>* Requires Premium</Text>}
                    </Card>

                    <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>Target CGPA Planner</Text>
                    <Card style={[styles.card, !isPremium && { opacity: 0.6 }]}>
                        {!isPremium ? (
                            <View style={styles.premiumLock}>
                                <Ionicons name="lock-closed" size={48} color={colors.warning} />
                                <Text style={[styles.lockText, { color: colors.text }]}>Unlock Premium to access the Target Planner.</Text>
                                <Button title="Unlock Premium" onPress={handlePremiumToggle} style={{ marginTop: 16 }} />
                            </View>
                        ) : (
                            <View>
                                <Input label="Current CGPA" placeholder="e.g. 7.5" keyboardType="numeric" value={currentCgpa} onChangeText={setCurrentCgpa} />
                                <Input label="Completed Credits" placeholder="e.g. 60" keyboardType="numeric" value={completedCredits} onChangeText={setCompletedCredits} />
                                <Input label="Target CGPA" placeholder="e.g. 8.0" keyboardType="numeric" value={targetCgpa} onChangeText={setTargetCgpa} />
                                <Input label="Upcoming Credits (e.g. next sem)" placeholder="e.g. 20" keyboardType="numeric" value={upcomingCredits} onChangeText={setUpcomingCredits} />
                                <Button title="Calculate Required SGPA" onPress={handleCalculateTarget} />

                                {requiredSgpa !== null && (
                                    <View style={[styles.resultBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                                        <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>You need an SGPA of:</Text>
                                        <Text style={[
                                            styles.resultValue,
                                            { color: requiredSgpa > 10 ? colors.danger : colors.success }
                                        ]}>
                                            {requiredSgpa.toFixed(2)}
                                        </Text>
                                        {requiredSgpa > 10 && (
                                            <Text style={[styles.impossibleText, { color: colors.danger }]}>
                                                It is impossible to achieve this target in the given credits.
                                            </Text>
                                        )}
                                    </View>
                                )}
                            </View>
                        )}
                    </Card>

                    <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>Cloud Sync (Firebase)</Text>
                    <Card style={[styles.card, !isPremium && { opacity: 0.6 }]}>
                        <View style={styles.premiumHeader}>
                            <Ionicons name="cloud-done" size={24} color={colors.primary} />
                            <Text style={[styles.premiumTitle, { color: colors.text }]}>Data Backup & Restore</Text>
                        </View>
                        <Text style={[styles.premiumDesc, { color: colors.textSecondary }]}>
                            Securely save your placements, SGPA, and attendance securely to the cloud. Never lose your progress.
                        </Text>

                        {isSyncing ? (
                            <View style={{ marginTop: 16, alignItems: 'center' }}>
                                <ActivityIndicator size="small" color={colors.primary} />
                                <Text style={{ color: colors.textSecondary, marginTop: 8 }}>Communicating with cloud...</Text>
                            </View>
                        ) : (
                            <View style={styles.syncButtons}>
                                <Button title="Backup Local Data" onPress={handleBackup} style={{ flex: 1, marginRight: 8 }} variant="secondary" />
                                <Button title="Restore from Cloud" onPress={handleRestore} style={{ flex: 1, marginLeft: 8 }} variant="secondary" />
                            </View>
                        )}

                        {!isPremium && <Text style={[styles.premiumHint, { color: colors.warning, marginLeft: 0 }]}>* Requires Premium</Text>}
                    </Card>

                    <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}>Account & Billing</Text>
                    <Card style={[styles.card, { borderColor: isPremium ? colors.success : colors.warning, borderWidth: 1 }]}>
                        <View style={styles.premiumHeader}>
                            <Ionicons name="star" size={24} color={isPremium ? colors.success : colors.warning} />
                            <Text style={[styles.premiumTitle, { color: colors.text }]}>
                                {isPremium ? 'GradTrack Premium Active' : 'GradTrack Basic'}
                            </Text>
                        </View>
                        <Text style={[styles.premiumDesc, { color: colors.textSecondary }]}>
                            {isPremium
                                ? 'You have full access to all premium features including Dark Mode, PDF Export, and Target Planners.'
                                : 'Upgrade to Premium to remove limits, unlock Dark Mode, generate PDFs, and access the Target Planner.'}
                        </Text>
                        <Button
                            title={isPremium ? "Revoke Premium (Dev)" : "Unlock Premium Now"}
                            variant={isPremium ? "danger" : "primary"}
                            onPress={handlePremiumToggle}
                            style={{ marginTop: 16 }}
                        />
                    </Card>
                </ScrollView>
            </KeyboardAvoidingView>
        </ScreenWrapper>
    );
};

const styles = StyleSheet.create({
    scrollContent: {
        paddingVertical: 16,
        paddingBottom: 40,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
        marginLeft: 4,
    },
    card: {
        padding: 20,
        marginBottom: 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rowText: {
        fontSize: 16,
        marginLeft: 12,
        fontWeight: '500',
    },
    subText: {
        fontSize: 14,
        fontWeight: '600',
    },
    premiumHint: {
        fontSize: 12,
        marginTop: 8,
        marginLeft: 36,
    },
    themesSection: {
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(150,150,150,0.2)'
    },
    colorPalette: {
        flexDirection: 'row',
        marginTop: 16,
        marginLeft: 36,
        alignItems: 'center',
    },
    colorCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 16,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    colorCircleSelected: {
        transform: [{ scale: 1.1 }],
    },
    premiumLock: {
        alignItems: 'center',
        padding: 20,
    },
    lockText: {
        marginTop: 12,
        fontSize: 16,
        textAlign: 'center',
    },
    resultBox: {
        marginTop: 20,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
    },
    resultLabel: {
        fontSize: 14,
    },
    resultValue: {
        fontSize: 32,
        fontWeight: 'bold',
        marginTop: 8,
    },
    impossibleText: {
        fontSize: 12,
        marginTop: 8,
        textAlign: 'center',
    },
    premiumHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    premiumTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginLeft: 8,
    },
    premiumDesc: {
        fontSize: 14,
        lineHeight: 20,
    },
    syncButtons: {
        flexDirection: 'row',
        marginTop: 16,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarBox: {
        height: 60,
        width: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    profileInfo: {
        marginLeft: 16,
    },
    emailText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    statusText: {
        fontSize: 14,
        marginTop: 4,
        fontWeight: '600',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(150,150,150,0.2)',
        marginVertical: 16,
    },
    referralBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(150,150,150,0.05)',
        padding: 12,
        borderRadius: 8,
    },
    referralCodeText: {
        fontSize: 22,
        fontWeight: 'bold',
        letterSpacing: 2,
        marginTop: 4,
    },
    referralHint: {
        fontSize: 12,
        marginTop: 8,
        textAlign: 'center',
    },
});
