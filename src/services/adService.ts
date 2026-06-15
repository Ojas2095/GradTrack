import { Platform } from 'react-native';

let mobileAds: any = null;
let MaxAdContentRating: any = null;
let InterstitialAd: any = null;
let AdEventType: any = null;
let TestIds: any = null;

if (Platform.OS !== 'web') {
    const Ads = require('react-native-google-mobile-ads');
    mobileAds = Ads.default;
    MaxAdContentRating = Ads.MaxAdContentRating;
    InterstitialAd = Ads.InterstitialAd;
    AdEventType = Ads.AdEventType;
    TestIds = Ads.TestIds;
}

export const initializeAds = async () => {
    if (Platform.OS === 'web') return;
    try {
        await mobileAds().setRequestConfiguration({
            maxAdContentRating: MaxAdContentRating.G,
            tagForChildDirectedTreatment: true,
            tagForUnderAgeOfConsent: true,
            testDeviceIdentifiers: ['EMULATOR'],
        });
        await mobileAds().initialize();
        console.log("AdMob Initialized successfully.");
    } catch (error) {
        console.error("AdMob Initialization failed:", error);
    }
};

// Test unit IDs are used to avoid ban during development.
export const INTERSTITIAL_UNIT = (Platform.OS !== 'web' && __DEV__) ? TestIds.INTERSTITIAL : 'ca-app-pub-7777551540122438/6633133868';
export const BANNER_UNIT = (Platform.OS !== 'web' && __DEV__) ? TestIds.BANNER : 'ca-app-pub-7777551540122438/3439994316';

let interstitial: any = null;
let interstitialLoaded = false;

export const loadInterstitial = () => {
    if (Platform.OS === 'web') return;

    interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_UNIT, {
        requestNonPersonalizedAdsOnly: true,
    });

    interstitial.addAdEventListener(AdEventType.LOADED, () => {
        interstitialLoaded = true;
    });

    interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        interstitialLoaded = false;
        loadInterstitial();
    });

    interstitial.load();
};

export const showInterstitialIfAvailable = () => {
    if (Platform.OS === 'web') return false;

    if (interstitialLoaded && interstitial) {
        interstitial.show();
        interstitialLoaded = false;
        return true;
    }
    return false;
};
