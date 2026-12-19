import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Card, CardColor } from '@shesh-chal/shared';
import type { GameState } from '@shesh-chal/engine';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { getPlayRequirements } from '@shesh-chal/engine';
import { COLOR_META } from '@shesh-chal/shared';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { getActionLabel, localizeNumber } from '../../utils/cardLabels';

export function PlayRequirementsHint({
  topDiscard,
  activeColor,
  isMyTurn,
  phase,
  currentPlayerName,
}: {
  topDiscard: Card;
  activeColor: CardColor;
  isMyTurn: boolean;
  phase: GameState['phase'];
  currentPlayerName: string;
}) {
  const { t } = useTranslation();
  const requirements = getPlayRequirements(topDiscard, activeColor);

  let message: string;
  if (phase === 'awaiting_color') {
    message = t('game.chooseColor');
  } else if (phase === 'awaiting_handswap_target') {
    message = t('game.chooseTarget');
  } else if (phase === 'awaiting_storm') {
    message = t('game.phaseAwaitingStorm');
  } else if (phase === 'awaiting_riddle_answer') {
    message = t('game.phaseAwaitingRiddle');
  } else if (phase === 'shesh_window') {
    message = t('game.phaseSheshWindow');
  } else if (!isMyTurn) {
    message = t('game.waitingForActor', { name: currentPlayerName });
  } else {
    message = '';
  }

  return (
    <View style={[styles.chip, (!isMyTurn || phase !== 'playing') && styles.waiting]}>
      {message ? (
        <Text numberOfLines={1} style={styles.text}>{message}</Text>
      ) : (
        <>
          <Text style={styles.text}>{t('game.playReqPrefix')}</Text>
          <View style={styles.match}>
            <View
              style={[
                styles.colorDot,
                { backgroundColor: COLOR_META[requirements.activeColor].hex },
              ]}
            />
            <Text style={styles.text}>{t(`cards.${requirements.activeColor}`)}</Text>
          </View>
          {requirements.matchNumber !== undefined ? (
            <Text style={styles.text}>
              · {localizeNumber(requirements.matchNumber, t('gameFeed.locale'))}
            </Text>
          ) : null}
          {requirements.matchAction ? (
            <Text style={styles.text}>
              · {t('game.playReqAnother', { name: getActionLabel(requirements.matchAction, t) })}
            </Text>
          ) : null}
          {requirements.wildAllowed ? (
            <View style={styles.match}>
              <MaterialCommunityIcons name="cards-outline" size={14} color={colors.gold} />
              <Text style={styles.wild}>{t('game.playReqWild')}</Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'center',
    maxWidth: '96%',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,211,106,0.28)',
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  waiting: { borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.035)' },
  match: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  colorDot: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: '#FFFFFF' },
  text: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBn,
    fontSize: 11,
  },
  wild: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: 11 },
});
