import React from 'react';
import { View, StyleSheet, Text, Platform } from 'react-native';

let BannerAd: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;

if (Platform.OS !== 'web') {
    const Ads = require('react-native-google-mobile-ads');
    BannerAd = Ads.BannerAd;
    BannerAdSize = Ads.BannerAdSize;
    TestIds = Ads.TestIds;
}

// 🔴 LIVE AdMob Ad Unit ID — do not replace with test ID in production
const LIVE_BANNER_ID = 'ca-app-pub-7777551540122438/8673249514';
const adUnitId = (Platform.OS !== 'web') ? LIVE_BANNER_ID : '';

export const CustomBannerAd = () => {
    if (Platform.OS === 'web') {
        return (
            <View style={[styles.container, styles.webPlaceholder]}>
                <Text style={{ color: '#666' }}>Ads not supported on web</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <BannerAd
                unitId={adUnitId}
                size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
                requestOptions={{
                    requestNonPersonalizedAdsOnly: true,
                }}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
    },
    webPlaceholder: {
        height: 50,
        backgroundColor: '#f0f0f0',
        borderRadius: 8,
        marginHorizontal: 16,
    }
});
