import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function SheshOverlay({
  lang,
  onAnnounce,
}: {
  lang: string;
  onAnnounce: () => void;
}) {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(2.5);
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      setSecondsLeft(Math.max(0, 2.5 - elapsed));
    }, 100);
    return () => clearInterval(interval);
  }, []);
  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable style={styles.button} onPress={onAnnounce}>
        <Text style={styles.buttonText}>{t('game.shesh')}</Text>
        <Text style={styles.timer}>{secondsLeft.toFixed(1)}s</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  button: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: spacing.xl, paddingHorizontal: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFFFFF', elevation: 12 },
  buttonText: { color: '#1A1A1A', fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: 32 },
  timer: { color: '#1A1A1A', fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyEn, marginTop: 4, fontWeight: '700' },
});
