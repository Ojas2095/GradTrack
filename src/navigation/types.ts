import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompositeScreenProps } from '@react-navigation/native';

export type RootStackParamList = {
    MainTabs: undefined;
};

export type MainTabParamList = {
    Home: undefined;
    Analytics: undefined;
    Calculators: undefined;
    Trackers: undefined;
    Settings: undefined;
};

export type CalculatorsTabParamList = {
    SgpaList: undefined;
    CgpaList: undefined;
};

export type TrackersTabParamList = {
    Placements: undefined;
    Internships: undefined;
    Projects: undefined;
    Attendance: undefined;
    DSAPrep: undefined;
    InterviewPrep: undefined;
};

// Global types for easy importing into screens
export type MainTabScreenProps<T extends keyof MainTabParamList> = BottomTabScreenProps<
    MainTabParamList,
    T
>;

// Add global namespace for useNavigation type support
declare global {
    namespace ReactNavigation {
        interface RootParamList extends RootStackParamList { }
    }
}
