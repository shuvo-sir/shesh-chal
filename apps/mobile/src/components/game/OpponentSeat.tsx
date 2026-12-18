import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PlayerState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { useResponsive } from '../../hooks/useResponsive';
import { CardBack } from '../card/CardBack';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface OpponentSeatProps {
  player: Pick<PlayerState, 'id' | 'name' | 'connected'> &
    Partial<Pick<PlayerState, 'hand'>> & { handCount?: number };
  isCurrent: boolean;
  offline?: boolean;
}

function OpponentSeatComponent({
  player,
  isCurrent,
  offline = false,
}: OpponentSeatProps) {
  const { t } = useTranslation();
  const { cardWidth } = useResponsive();
  const cardCount = player.handCount ?? player.hand?.length ?? 0;
  const shownCards = Math.min(cardCount, 3);
  const backWidth = Math.round(cardWidth * 0.52);
  const overlap = Math.round(backWidth * 0.62);

  return (
    <View
      accessible
      accessibilityLabel={`${player.name}, ${t('game.cardCount', { count: cardCount })}${isCurrent ? `, ${t('game.yourTurn')}` : ''}${offline ? `, ${t('online.offlineBadge')}` : ''}`}
      style={[styles.wrap, isCurrent && styles.current]}
    >
      <View style={styles.nameRow}>
        <Text style={styles.name} numberOfLines={1}>
          {player.name}
        </Text>
        {offline ? (
          <Text style={styles.offline}>{t('online.offlineBadge')}</Text>
        ) : null}
      </View>
      <View style={[styles.stack, { height: Math.round(backWidth * 1.48) }]}>
        {Array.from({ length: shownCards }, (_, index) => (
          <View
            key={`${player.id}-back-${index}`}
            style={index > 0 ? { marginLeft: -overlap } : undefined}
          >
            <CardBack width={backWidth} />
          </View>
        ))}
      </View>
      <Text style={styles.count} accessibilityLiveRegion="polite">
        {t('game.cardCount', { count: cardCount })}
      </Text>
    </View>
  );
}

export const OpponentSeat = React.memo(OpponentSeatComponent);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: 14,
    minWidth: 100,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  current: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(242,193,78,0.12)',
    shadowColor: colors.accent,
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 5,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 150 },
  name: {
    flexShrink: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    marginBottom: 4,
  },
  offline: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamilyEn,
    fontSize: 9,
    marginBottom: 4,
  },
  stack: { flexDirection: 'row', alignItems: 'center' },
  count: {
    color: colors.accent,
    fontFamily: typography.fontFamilyEn,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    marginTop: 4,
  },
});
