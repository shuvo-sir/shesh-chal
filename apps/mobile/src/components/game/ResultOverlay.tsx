import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { GameState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { triggerFeedback } from '../../services/feedback';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export function ResultOverlay({
  state,
  humanPlayerId,
  xpGained,
  achievements = [],
  onPlayAgain,
  homeLabel,
  onHome,
  onProfile,
}: {
  state: Pick<GameState, 'winnerId'> & {
    players: Array<
      Pick<GameState['players'][number], 'id' | 'name' | 'hand'> & {
        handCount?: number;
      }
    >;
  };
  humanPlayerId: string;
  xpGained?: number;
  achievements?: string[];
  onPlayAgain?: () => void;
  homeLabel?: string;
  onHome: () => void;
  onProfile?: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const reveal = useRef(new Animated.Value(0)).current;
  const winner = state.players.find((player) => player.id === state.winnerId);
  const iWon = state.winnerId === humanPlayerId;
  useEffect(() => {
    Animated.spring(reveal, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 150,
    }).start();
    triggerFeedback(iWon ? 'win' : 'error', iWon ? 'success' : 'warning');
    return () => reveal.stopAnimation();
  }, [iWon, reveal]);

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onHome}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              maxWidth: Math.min(440, width - spacing.xl * 2),
              opacity: reveal,
              transform: [
                {
                  scale: reveal.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.86, 1],
                  }),
                },
                {
                  translateY: reveal.interpolate({
                    inputRange: [0, 1],
                    outputRange: [18, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {iWon ? <Confetti /> : null}
          <Text style={styles.emoji}>{iWon ? '🏆' : '🎴'}</Text>
          <Text style={styles.title}>
            {iWon
              ? t('game.win')
              : t('online.playerWon', { name: winner?.name ?? '' })}
          </Text>
          <View style={styles.stats}>
            {state.players.map((player) => (
              <View key={player.id} style={styles.row}>
                <Text style={styles.name}>{player.name}</Text>
                <Text style={styles.count}>
                  {t('game.cardCount', {
                    count: player.handCount ?? player.hand.length,
                  })}
                </Text>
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
            <Pressable
              onPress={() => {
                triggerFeedback('click', 'selection');
                onProfile();
              }}
              style={styles.button}
            >
              <Text style={styles.buttonText}>{t('progression.viewProfile')}</Text>
            </Pressable>
          )}
          {onPlayAgain ? (
            <Pressable
              onPress={() => {
                triggerFeedback('click', 'selection');
                onPlayAgain();
              }}
              style={[styles.button, styles.primary]}
            >
              <Text style={[styles.buttonText, styles.primaryText]}>{t('game.playAgain')}</Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => {
              triggerFeedback('click', 'selection');
              onHome();
            }}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{homeLabel ?? t('game.home')}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Confetti() {
  const pieces = [
    { left: '12%', top: 24, color: '#E53935', rotate: '24deg' },
    { left: '25%', top: 9, color: '#2475D5', rotate: '-22deg' },
    { left: '70%', top: 11, color: '#219B59', rotate: '31deg' },
    { left: '84%', top: 30, color: '#E8AC16', rotate: '-28deg' },
    { left: '7%', top: 88, color: '#E8AC16', rotate: '36deg' },
    { left: '91%', top: 96, color: '#2475D5', rotate: '-15deg' },
  ];

  return (
    <>
      {pieces.map((piece, index) => (
        <View
          key={index}
          style={[
            styles.confetti,
            {
              left: piece.left,
              top: piece.top,
              backgroundColor: piece.color,
              transform: [{ rotate: piece.rotate }],
            },
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { backgroundColor: colors.bgElevated, borderRadius: 20, padding: spacing.xl, width: '100%', alignItems: 'center', overflow: 'hidden' },
  confetti: { position: 'absolute', width: 7, height: 18, borderRadius: 2 },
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
