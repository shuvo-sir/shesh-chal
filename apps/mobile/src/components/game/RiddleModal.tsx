import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PendingRiddle } from '@shesh-chal/engine';
import { RIDDLES } from '../../data/riddles';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { GlassPanel } from '../ui/GlassPanel';

const TIMER_MS = 10000;

export function RiddleModal({
  lang,
  riddle,
  onAnswer,
  onTimeout,
}: {
  lang: string;
  riddle: PendingRiddle;
  onAnswer: (optionIndex: number) => void;
  onTimeout: () => void;
}) {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(TIMER_MS / 1000);
  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const left = Math.max(0, Math.ceil((TIMER_MS - elapsed) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(interval);
        onTimeout();
      }
    }, 250);
    return () => clearInterval(interval);
  }, [onTimeout]);

  const data = RIDDLES.find((item) => item.id === riddle.questionId);
  if (!data) return null;
  const question = lang === 'bn' ? data.questionBn : data.questionEn;
  const options = lang === 'bn' ? data.optionsBn : data.optionsEn;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <GlassPanel style={styles.card} contentStyle={styles.cardContent}>
          <View style={styles.timerRow}>
            <Text style={styles.timer}>{t('game.seconds', { count: secondsLeft })}</Text>
          </View>
          <View style={styles.timerTrack}>
            <LinearGradient
              colors={[colors.gold, colors.accentDark]}
              style={[styles.timerFill, { width: `${(secondsLeft / (TIMER_MS / 1000)) * 100}%` }]}
            />
          </View>
          <Text style={styles.title}>{t('game.riddle')}</Text>
          <Text style={styles.question}>{question}</Text>
          {options.map((option, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              onPress={() => {
                triggerFeedback('click', 'selection');
                onAnswer(index);
              }}
              style={styles.option}
            >
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          ))}
        </GlassPanel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  card: { width: '100%', maxWidth: 420 },
  cardContent: { padding: spacing.xl },
  timerRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  timer: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.lg, fontWeight: '700' },
  timerTrack: { height: 5, borderRadius: 3, backgroundColor: colors.bgDeep, overflow: 'hidden', marginTop: spacing.sm, marginBottom: spacing.md },
  timerFill: { height: '100%', borderRadius: 3 },
  title: { color: colors.textSecondary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, letterSpacing: 1, marginBottom: spacing.sm },
  question: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.lg, marginBottom: spacing.lg },
  option: { backgroundColor: colors.bgCard, paddingVertical: spacing.lg, paddingHorizontal: spacing.lg, borderRadius: 12, marginBottom: spacing.sm },
  optionText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md },
});
