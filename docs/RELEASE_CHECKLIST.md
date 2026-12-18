# Android release checklist

## Before building

- [ ] Confirm the app name, Android package, version, icon, adaptive icon, splash screen, and VIBRATE permission in `apps/mobile/app.json`.
- [ ] Confirm the build profiles in `apps/mobile/eas.json`.
- [ ] Configure the EAS project with `eas build:configure` and keep its generated project ID in the app config.
- [ ] Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` as EAS environment variables for the target build environment. Do not commit credentials.
- [ ] Run `npm run generate:assets`, `npm run verify`, and `npx expo-doctor`.
- [ ] Complete the device and multiplayer checks in `docs/QA_CHECKLIST.md`.

## Build and publish

- [ ] Build an installable internal APK: `eas build --platform android --profile preview`.
- [ ] Install the APK on a physical Android device and verify startup, sound/haptics, offline gameplay, and authenticated online gameplay.
- [ ] Confirm the production profile generates an Android App Bundle: `eas build --platform android --profile production`.
- [ ] Review the release notes, privacy policy, store listing, screenshots, and generated `store-assets/` images.
- [ ] Submit the production build only after internal QA and Play Console review are complete.

Production builds use the EAS-managed Android signing credentials; protect access to the EAS account and signing credentials.
