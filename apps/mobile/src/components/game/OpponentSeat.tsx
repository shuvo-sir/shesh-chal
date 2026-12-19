import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { BotDifficulty } from '@shesh-chal/engine';
import type { PlayerState } from '@shesh-chal/engine';
import { useTranslation } from 'react-i18next';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface OpponentSeatProps {
  player: Pick<PlayerState, 'id' | 'name' | 'connected'> &
    Partial<Pick<PlayerState, 'hand'>> & { handCount?: number };
  isCurrent: boolean;
  isBot: boolean;
  difficulty?: BotDifficulty;
  actorPulseToken?: number;
}

function OpponentSeatComponent({
  player,
  isCurrent,
  isBot,
  difficulty,
  actorPulseToken,
}: OpponentSeatProps) {
  const { t } = useTranslation();
  const pulse = useRef(new Animated.Value(0)).current;
  const cardCount = player.handCount ?? player.hand?.length ?? 0;
  const offline = !player.connected;

  useEffect(() => {
    if (actorPulseToken === undefined) return;
    pulse.setValue(0);
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 140, useNativeDriver: false }),
      Animated.timing(pulse, { toValue: 0, duration: 420, useNativeDriver: false }),
    ]).start();
  }, [actorPulseToken, pulse]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${player.name}, ${isBot ? t('ui.aiOpponent') : t('ui.humanPlayer')}, ${t('game.cardCount', { count: cardCount })}${isCurrent ? `, ${t('game.yourTurn')}` : ''}${offline ? `, ${t('online.offlineBadge')}` : ''}`}
      style={[
        styles.wrap,
        isCurrent && styles.current,
        {
          backgroundColor: pulse.interpolate({
            inputRange: [0, 1],
            outputRange: ['rgba(255,255,255,0.04)', 'rgba(242,193,78,0.26)'],
          }),
        },
      ]}
    >
      <View style={[styles.avatar, isBot && styles.botAvatar]}>
        <Text style={styles.avatarText}>
          {player.name.trim().charAt(0).toUpperCase() || '•'}
        </Text>
      </View>
      <View style={styles.identityCopy}>
        <Text style={styles.name} numberOfLines={1}>{player.name}</Text>
        <View style={styles.meta}>
          {isBot && difficulty ? (
            <Text style={styles.detail}>{t(`settings.${difficulty}`)}</Text>
          ) : offline ? (
            <Text style={styles.offline}>{t('online.offlineBadge')}</Text>
          ) : null}
          <Text style={styles.count}>{t('game.cardCount', { count: cardCount })}</Text>
        </View>
      </View>
      {isCurrent ? <View style={styles.turnDot} /> : null}
    </Animated.View>
  );
}

export const OpponentSeat = React.memo(OpponentSeatComponent);

const styles = StyleSheet.create({
  wrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  current: {
    borderColor: colors.gold,
    shadowColor: colors.gold,
    shadowOpacity: 0.3,
    shadowRadius: 7,
    elevation: 3,
  },
  avatar: {
    width: 27,
    height: 27,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  botAvatar: { backgroundColor: 'rgba(242,193,78,0.15)', borderColor: colors.goldDark },
  avatarText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.xs, fontWeight: '700' },
  identityCopy: { flex: 1, minWidth: 0 },
  name: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3 },
  detail: { color: colors.textMuted, fontFamily: typography.fontFamilyEn, fontSize: 9, textTransform: 'capitalize' },
  offline: { color: colors.textSecondary, fontFamily: typography.fontFamilyEn, fontSize: 9 },
  count: { color: colors.accent, fontFamily: typography.fontFamilyEn, fontSize: 9, fontWeight: '700' },
  turnDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold },
});
