import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Card, CardColor } from '@shesh-chal/shared';
import type { GameState } from '@shesh-chal/engine';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { getPlayRequirements } from '@shesh-chal/engine';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { getActionLabel } from '../../utils/cardLabels';

export function CoachCard({
  state,
  viewerId,
  hasLegalMove,
  activeColor,
  topDiscard,
  onSkip,
}: {
  state: GameState;
  viewerId: string;
  hasLegalMove: boolean;
  activeColor: CardColor;
  topDiscard: Card;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const currentPlayer = state.players[state.currentPlayerIndex];
  const isMyTurn = currentPlayer?.id === viewerId;
  const requirements = getPlayRequirements(topDiscard, activeColor);
  const match = requirements.matchNumber !== undefined
    ? String(requirements.matchNumber)
    : requirements.matchAction
      ? getActionLabel(requirements.matchAction, t)
      : t('game.playReqWild');

  let message: string;
  switch (state.phase) {
    case 'playing':
      message = isMyTurn
        ? hasLegalMove
          ? t('game.coachYourTurn', {
              color: t(`cards.${activeColor}`),
              match,
            })
          : t('game.coachNoMove')
        : t('game.coachWaiting', { name: currentPlayer?.name ?? '' });
      break;
    case 'awaiting_color':
      message = state.pending.color?.chooserId === viewerId
        ? t('game.coachChooseColor')
        : t('game.coachWaiting', { name: state.pending.color?.chooserId
            ? state.players.find((player) => player.id === state.pending.color?.chooserId)?.name ?? ''
            : currentPlayer?.name ?? '' });
      break;
    case 'awaiting_handswap_target':
      message = state.pending.handSwap?.chooserId === viewerId
        ? t('game.coachChooseTarget')
        : t('game.coachWaiting', {
            name: state.players.find(
              (player) => player.id === state.pending.handSwap?.chooserId,
            )?.name ?? currentPlayer?.name ?? '',
          });
      break;
    case 'awaiting_storm':
      message = t('game.coachStorm');
      break;
    case 'awaiting_riddle_answer':
      message = state.pending.riddle?.answerPlayerId === viewerId
        ? t('game.coachRiddle')
        : t('game.coachWaiting', {
            name: state.players.find(
              (player) => player.id === state.pending.riddle?.answerPlayerId,
            )?.name ?? currentPlayer?.name ?? '',
          });
      break;
    case 'shesh_window':
      message = state.pending.shesh?.playerId === viewerId
        ? t('game.coachSheshYou')
        : t('game.coachSheshOther', {
            name: state.players.find(
              (player) => player.id === state.pending.shesh?.playerId,
            )?.name ?? '',
          });
      break;
    case 'ended':
      return null;
  }

  return (
    <View style={styles.card}>
      <MaterialCommunityIcons name="lightbulb-on-outline" size={19} color={colors.gold} />
      <Text style={styles.message}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('game.skipTutorial')}
        onPress={onSkip}
        style={styles.skip}
      >
        <Text style={styles.skipText}>{t('game.skipTutorial')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,211,106,0.52)',
    backgroundColor: 'rgba(242,193,78,0.1)',
  },
  message: {
    flex: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBn,
    fontSize: typography.sizes.xs,
  },
  skip: { paddingHorizontal: spacing.xs, paddingVertical: spacing.xs },
  skipText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: 10 },
});
