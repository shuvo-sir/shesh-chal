import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GameState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function ResultOverlay({
  lang,
  state,
  humanPlayerId,
  xpGained,
  achievements = [],
  onPlayAgain,
  onHome,
  onProfile,
}: {
  lang: string;
  state: GameState;
  humanPlayerId: string;
  xpGained?: number;
  achievements?: string[];
  onPlayAgain: () => void;
  onHome: () => void;
  onProfile?: () => void;
}) {
  const { t } = useTranslation();
  const winner = state.players.find((player) => player.id === state.winnerId);
  const iWon = state.winnerId === humanPlayerId;
  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.emoji}>{iWon ? '🏆' : '🎴'}</Text>
          <Text style={styles.title}>
            {iWon
              ? t('game.win')
              : lang === 'bn'
                ? `${winner?.name ?? ''} জিতেছে`
                : `${winner?.name ?? ''} wins`}
          </Text>
          <View style={styles.stats}>
            {state.players.map((player) => (
              <View key={player.id} style={styles.row}>
                <Text style={styles.name}>{player.name}</Text>
                <Text style={styles.count}>{player.hand.length}</Text>
              </View>
            ))}
          </View>
          {typeof xpGained === 'number' && (
            <Text style={styles.reward}>
              {t('progression.xpEarned', { xp: xpGained })}
            </Text>
          )}
          {achievements.length > 0 && (
            <Text style={styles.achievement}>
              {t('progression.achievementUnlocked')}
            </Text>
          )}
          {onProfile && (
            <Pressable onPress={onProfile} style={styles.button}>
              <Text style={styles.buttonText}>{t('progression.viewProfile')}</Text>
            </Pressable>
          )}
          <Pressable onPress={onPlayAgain} style={[styles.button, styles.primary]}>
            <Text style={[styles.buttonText, styles.primaryText]}>{t('game.playAgain')}</Text>
          </Pressable>
          <Pressable onPress={onHome} style={styles.button}>
            <Text style={styles.buttonText}>{t('game.home')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.bgElevated, borderRadius: 20, padding: spacing.xl, width: '100%', maxWidth: 400, alignItems: 'center' },
  emoji: { fontSize: 64, marginBottom: spacing.sm },
  title: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '800', fontSize: typography.sizes.xl, textAlign: 'center', marginBottom: spacing.lg },
  stats: { width: '100%', marginBottom: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  name: { color: colors.textPrimary, fontFamily: typography.fontFamilyBn, fontSize: typography.sizes.md },
  count: { color: colors.accent, fontFamily: typography.fontFamilyEn, fontSize: typography.sizes.md, fontWeight: '700' },
  reward: { color: colors.success, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700', marginBottom: spacing.sm },
  achievement: { color: colors.accent, fontFamily: typography.fontFamilyBnBold, marginBottom: spacing.sm },
  button: { width: '100%', backgroundColor: colors.bgCard, paddingVertical: spacing.lg, borderRadius: 12, alignItems: 'center', marginTop: spacing.sm },
  primary: { backgroundColor: colors.accent },
  buttonText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  primaryText: { color: '#1A1A1A' },
});
