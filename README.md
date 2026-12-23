# GradTrack

A mobile app for engineering students to track grades, attendance and placement preparation in one place. Built with React Native, Expo and TypeScript.

## What it does

- **Grades:** SGPA and CGPA calculators on the 10-point scale, and the SGPA you'd need to reach a target CGPA
- **Attendance:** subject-wise tracking with reminders
- **Placements:** trackers for placements, internships, projects, DSA practice and interview preparation
- **Analytics:** charts of your progress
- **Accounts:** Firebase sign-in, with optional cloud backup

Your trackers are stored on the device and only uploaded if you use cloud sync. Signing up saves your profile in Firebase.

## Run it

```bash
npm install
npx expo start
```

Google sign-in, ads and payments use native modules, so they need a development build instead of Expo Go:

```bash
npx expo run:android
```

Type-check with `npx tsc --noEmit`.

## Using your own Firebase project

Replace the values in `src/services/firebaseConfig.ts`. Backups are stored in `userBackups/{uid}`, so allow each user to reach only their own document in your Firestore rules:

```
match /userBackups/{uid} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

## Project layout

- `src/screens`: one folder per area of the app
- `src/services`: storage, Firebase, notifications, ads and badges
- `src/utils/calculations.ts`: SGPA, CGPA and target SGPA formulas
