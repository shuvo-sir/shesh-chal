# QA checklist

## Local checks

- [ ] Run `npm install`, `npm run generate:assets`, and `npm run verify` from the repository root.
- [ ] Run `npx expo-doctor` from `apps/mobile`.
- [ ] Confirm the generated PNG dimensions and that each WAV opens and plays on a device.
- [ ] Confirm the game can start, finish, and restart without changing the existing rules or routes.

## Gameplay and layout

- [ ] Test practice games with 2–6 total players, including hands with many cards.
- [ ] Confirm legal/illegal moves, draw/pass, color choice, hand swap, Storm, Riddle, Shesh announce/catch, and game-over flows.
- [ ] Test portrait and landscape layouts on a narrow phone and a tablet-sized viewport.
- [ ] Confirm card symbols and patterns distinguish colors without relying on color alone.
- [ ] Check that opponent card backs, hand counts, current-turn emphasis, and disconnected badges update correctly.

## Accessibility and localization

- [ ] Switch between Bengali and English; check every changed screen, dialog, card, status, and error.
- [ ] Navigate the game with a screen reader and verify card/action labels and live hand counts.
- [ ] Check focus targets, contrast on dark surfaces/card faces, and system text scaling.
- [ ] Verify invalid moves and failed online actions are announced in a localized error toast.

## Sound and haptics

- [ ] Test sound and vibration enabled and disabled independently in Settings.
- [ ] Confirm the test-sound control and game events produce sound on Android/iOS.
- [ ] Confirm web safely omits native sound and haptic playback.

## Online multiplayer

- [ ] Use two authenticated devices with the configured Supabase project to create, join, leave, and resume a private room.
- [ ] Play through each online action and verify the opponent's private hand and Storm/Riddle answers remain hidden.
- [ ] Disconnect and reconnect a client; verify the offline badge and presence update.
