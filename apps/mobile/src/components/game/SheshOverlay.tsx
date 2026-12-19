import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function SheshOverlay({
  mode,
  onAction,
  targetName,
}: {
  mode: 'announce' | 'catch';
  onAction: () => void;
  targetName?: string;
}) {
  const isCatch = mode === 'catch';
  const buttonColor = isCatch ? colors.cardRed : colors.accent;
  const textColor = isCatch ? '#FFFFFF' : '#1A1A1A';
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(2.5);
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = (Date.now() - start) / 1000;
      setSecondsLeft(Math.max(0, 2.5 - elapsed));
    }, 100);
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    triggerFeedback(isCatch ? 'error' : 'shesh', isCatch ? 'warning' : 'medium');
    return () => {
      clearInterval(interval);
      animation.stop();
    };
  }, [isCatch, pulse]);
  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isCatch ? t('game.catch') : t('game.shesh')}
          style={[styles.button, { backgroundColor: buttonColor }]}
          onPress={() => {
            triggerFeedback('click', 'selection');
            onAction();
          }}
        >
          <View style={styles.timerTrack}>
            <View
              style={[
                styles.timerFill,
                { width: `${(secondsLeft / 2.5) * 100}%` },
              ]}
            />
          </View>
          <Text style={[styles.buttonText, { color: textColor }]}>
            {isCatch ? t('game.catch') : t('game.shesh')}
          </Text>
          {isCatch && targetName && (
            <Text style={[styles.subText, { color: textColor }]}>
              {targetName}
            </Text>
          )}
          <Text style={[styles.timer, { color: textColor }]}>
            {t('game.seconds', { count: Number(secondsLeft.toFixed(1)) })}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  button: { minWidth: 210, borderRadius: 999, paddingVertical: spacing.xl, paddingHorizontal: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFFFFF', elevation: 12 },
  timerTrack: { width: '100%', height: 4, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.28)', marginBottom: spacing.sm, overflow: 'hidden' },
  timerFill: { height: '100%', backgroundColor: '#FFFFFF', borderRadius: 3 },
  buttonText: { fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: 32 },
  subText: { fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, fontWeight: '700', marginTop: 4 },
  timer: { fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyEn, marginTop: 4, fontWeight: '700' },
});
