import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import { useSettingsStore } from '../state/settingsStore';

const soundSources = {
  click: require('../../assets/audio/click.wav'),
  play: require('../../assets/audio/play.wav'),
  draw: require('../../assets/audio/draw.wav'),
  flip: require('../../assets/audio/flip.wav'),
  skip: require('../../assets/audio/skip.wav'),
  reverse: require('../../assets/audio/reverse.wav'),
  storm: require('../../assets/audio/storm.wav'),
  shesh: require('../../assets/audio/shesh.wav'),
  win: require('../../assets/audio/win.wav'),
  error: require('../../assets/audio/error.wav'),
} satisfies Record<string, number>;

export type SoundName = keyof typeof soundSources;
export type HapticName =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

const players = new Map<SoundName, AudioPlayer>();
let audioModeReady: Promise<void> | null = null;

export async function playSound(name: SoundName): Promise<void> {
  if (Platform.OS === 'web' || !useSettingsStore.getState().soundEnabled) return;

  try {
    audioModeReady ??= setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
    });
    await audioModeReady;

    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(soundSources[name], {
        updateInterval: 100,
      });
      players.set(name, player);
    }

    if (player.playing) player.pause();
    await player.seekTo(0);
    player.play();
  } catch {
    return;
  }
}

export async function playHaptic(name: HapticName): Promise<void> {
  if (Platform.OS === 'web' || !useSettingsStore.getState().vibrationEnabled) return;

  try {
    switch (name) {
      case 'selection':
        await Haptics.selectionAsync();
        return;
      case 'light':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return;
      case 'medium':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        return;
      case 'heavy':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        return;
      case 'success':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      case 'warning':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return;
      case 'error':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
    }
  } catch {
    Vibration.vibrate(name === 'heavy' || name === 'error' ? 45 : 20);
  }
}

export function triggerFeedback(
  sound: SoundName,
  haptic: HapticName = 'light',
): void {
  void playSound(sound);
  void playHaptic(haptic);
}
