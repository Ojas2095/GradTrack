import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// 🚨 USER ACTION REQUIRED: PASTE YOUR FIREBASE CREDENTIALS HERE 👇
// Go to console.firebase.google.com -> Project Settings -> General -> Web App
const firebaseConfig = {
    apiKey: "AIzaSyBSCPL8WClEYhh9fjCIqqxrVEwRQIY0bgM",
    authDomain: "gradtrack-6b577.firebaseapp.com",
    projectId: "gradtrack-6b577",
    storageBucket: "gradtrack-6b577.firebasestorage.app",
    messagingSenderId: "430595329360",
    appId: "1:430595329360:web:f524125f98b9eca1d3b055"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

/**
 * Mocks pushing a JSON blob of all local AsyncStorage to Firestore under a specific User ID.
 */
export const syncToCloud = async (userId: string, dataBlob: any) => {
    try {
        const userRef = doc(db, 'userBackups', userId);
        await setDoc(userRef, {
            data: JSON.stringify(dataBlob),
            lastSynced: new Date().toISOString()
        });
        return true;
    } catch (e) {
        console.error("Cloud Sync Error:", e);
        return false;
    }
};

/**
 * Mocks pulling the JSON blob from Firestore to overwrite local storage.
 */
export const fetchFromCloud = async (userId: string) => {
    try {
        const userRef = doc(db, 'userBackups', userId);
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
            return JSON.parse(snapshot.data().data);
        }
        return null;
    } catch (e) {
        console.error("Cloud Fetch Error:", e);
        return null;
    }
};
