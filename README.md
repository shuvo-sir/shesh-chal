# Shesh Chal (শেষ চাল)

Original Bangla multiplayer card-shedding game.

Tagline: শেষ কার্ড যার, জয় তার!

## Development

    npm install
    npm run generate:assets
    npm run test:engine
    npm run typecheck
    npm run verify
    npm run mobile

## Mobile assets and release

Run `npm run generate:assets` whenever branding or sound assets need to be regenerated. The command creates the app icons, splash screen, store artwork, and short WAV sound effects without additional packages.

Android EAS profiles are in `apps/mobile/eas.json`. Before a build, configure the EAS project and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the EAS environment; do not commit secrets. From `apps/mobile`, run `eas build --platform android --profile preview` for an internal APK or use the `production` profile for an Android App Bundle.

Use [the QA checklist](./docs/QA_CHECKLIST.md) before release and [the release checklist](./docs/RELEASE_CHECKLIST.md) for EAS and Play Store preparation.
