# Dairy Farm App - ready to run (Expo SDK 58)

    npm install
    npx expo start            # scan QR with Expo Go

## Build an installable Android APK (cloud build, free tier)

    npm install -g eas-cli
    eas login
    eas build:configure       # accept defaults if asked
    eas build -p android --profile preview

When it finishes, EAS gives a download link/QR for the .apk. Open it on the phone and install
(allow "install unknown apps"). Data stays on the phone in SQLite; use Finance > Export backup regularly.
