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

## Build Android APK from GitHub Actions

The `Android APK` workflow runs on pushes to `main` and can also be started manually from the
repository's **Actions** tab. It uses the `preview` profile above and builds the APK with EAS Build.

One-time setup:

1. Create an Expo access token from your Expo account.
2. In the GitHub repository, open **Settings > Secrets and variables > Actions > New repository secret**.
3. Name the secret `EXPO_TOKEN` and paste the token as its value.

The workflow links this app to an Expo project on its first run. EAS builds the APK in the cloud;
the Actions run waits for completion and prints the build link in its logs. See
[Expo's access token guide](https://docs.expo.dev/accounts/programmatic-access/) for token details.
