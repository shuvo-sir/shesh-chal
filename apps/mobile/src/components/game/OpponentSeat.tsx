import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { BotDifficulty } from '@shesh-chal/engine';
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
  isBot: boolean;
  difficulty?: BotDifficulty;
}

function OpponentSeatComponent({
  player,
  isCurrent,
  isBot,
  difficulty,
}: OpponentSeatProps) {
  const { t } = useTranslation();
  const { cardWidth } = useResponsive();
  const cardCount = player.handCount ?? player.hand?.length ?? 0;
  const shownCards = Math.min(cardCount, 3);
  const backWidth = Math.round(cardWidth * 0.52);
  const backHeight = Math.round(backWidth * 1.48);
  const pulse = useRef(new Animated.Value(0)).current;
  const offline = !player.connected;

  useEffect(() => {
    if (!isCurrent) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [isCurrent, pulse]);

  return (
    <View
      accessible
      accessibilityLabel={`${player.name}, ${isBot ? t('ui.aiOpponent') : t('ui.humanPlayer')}, ${t('game.cardCount', { count: cardCount })}${isCurrent ? `, ${t('game.yourTurn')}` : ''}${offline ? `, ${t('online.offlineBadge')}` : ''}`}
      style={[styles.wrap, isCurrent && styles.current]}
    >
      {isCurrent ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.turnRing,
            {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0.95] }),
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.99, 1.04] }) }],
            },
          ]}
        />
      ) : null}
      <View style={styles.identity}>
        <View style={[styles.avatar, isBot && styles.botAvatar]}>
          <Text style={styles.avatarText}>{player.name.trim().charAt(0).toUpperCase() || '•'}</Text>
        </View>
        <View style={styles.identityCopy}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {player.name}
            </Text>
            {isBot ? <Text style={styles.botBadge}>{t('ui.aiOpponent')}</Text> : null}
          </View>
          {isBot && difficulty ? (
            <Text style={styles.difficulty}>{t(`settings.${difficulty}`)} {t('ui.aiOpponent')}</Text>
          ) : null}
          {offline ? <Text style={styles.offline}>{t('online.offlineBadge')}</Text> : null}
        </View>
      </View>
      <View
        style={[
          styles.stack,
          {
            width: backWidth + Math.max(0, shownCards - 1) * Math.round(backWidth * 0.18),
            height: backHeight + Math.max(0, shownCards - 1) * 5,
          },
        ]}
      >
        {Array.from({ length: shownCards }, (_, index) => (
          <View
            key={`${player.id}-back-${index}`}
            style={[
              styles.fanCard,
              {
                left: index * Math.round(backWidth * 0.1),
                top: index * 5,
                zIndex: index,
                transform: [{ rotate: `${(index - (shownCards - 1) / 2) * 7}deg` }],
              },
            ]}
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
    overflow: 'visible',
  },
  current: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(242,193,78,0.12)',
    shadowColor: colors.accent,
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 5,
  },
  turnRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: 164, marginBottom: spacing.xs },
  identityCopy: { flexShrink: 1 },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  botAvatar: { backgroundColor: 'rgba(242,193,78,0.15)', borderColor: colors.goldDark },
  avatarText: { color: colors.gold, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm, fontWeight: '700' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: 132 },
  name: {
    flexShrink: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    marginBottom: 1,
  },
  botBadge: { color: colors.gold, fontFamily: typography.fontFamilyEn, fontSize: 8, textTransform: 'uppercase' },
  difficulty: { color: colors.textMuted, fontFamily: typography.fontFamilyEn, fontSize: 9 },
  offline: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamilyEn,
    fontSize: 8,
    marginTop: 1,
  },
  stack: { position: 'relative', alignItems: 'flex-start', justifyContent: 'flex-start' },
  fanCard: { position: 'absolute' },
  count: {
    color: colors.accent,
    fontFamily: typography.fontFamilyEn,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    marginTop: 4,
  },
});
