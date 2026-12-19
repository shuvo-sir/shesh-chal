import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLOR_META, type Card } from '@shesh-chal/shared';
import { useTranslation } from 'react-i18next';
import type { PlayerView, ViewEvent } from '@shesh-chal/engine';
import type { FeedEntry } from '../../hooks/useGameEventFeed';
import { getViewEventActorId } from '../../hooks/useGameEventFeed';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { CardFace } from '../card/CardFace';
import { GlassPanel } from '../ui/GlassPanel';

export function GameEventBanner({
  entries,
  view,
  viewerId,
  onPress,
}: {
  entries: FeedEntry[];
  view: PlayerView;
  viewerId: string;
  onPress: () => void;
}) {
  const opacity = useRef(new Animated.Value(0.4)).current;
  const offset = useRef(new Animated.Value(-6)).current;
  const [displayedIndex, setDisplayedIndex] = useState(-1);
  const firstIndex = entries[0] ? entries[0].id - 1 : -1;
  const lastIndex = entries[entries.length - 1]
    ? entries[entries.length - 1]!.id - 1
    : -1;

  useEffect(() => {
    if (entries.length === 0) {
      setDisplayedIndex(-1);
      return;
    }
    setDisplayedIndex((current) => {
      if (current < 0) return lastIndex;
      if (current < firstIndex) return firstIndex;
      if (lastIndex - current > 4) return Math.max(firstIndex, lastIndex - 2);
      return current;
    });
  }, [entries.length, firstIndex, lastIndex]);

  const displayedEntry = entries.find((item) => item.id === displayedIndex + 1) ?? null;

  useEffect(() => {
    if (!displayedEntry || displayedIndex >= lastIndex) return;
    const nextEntry = entries.find((item) => item.id > displayedEntry.id);
    if (!nextEntry) return;
    const delay = getViewEventActorId(displayedEntry.event) === viewerId ? 1500 : 1200;
    const timer = setTimeout(() => {
      setDisplayedIndex((current) =>
        current === displayedIndex ? nextEntry.id - 1 : current,
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [displayedEntry, displayedIndex, entries, lastIndex, viewerId]);

  useEffect(() => {
    if (!displayedEntry || displayedEntry.event.type === 'game_ended') return;
    opacity.setValue(0);
    offset.setValue(-6);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(offset, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0.86, duration: 250, useNativeDriver: true }).start();
    }, getViewEventActorId(displayedEntry.event) === viewerId ? 1500 : 1200);
    return () => {
      clearTimeout(timer);
      opacity.stopAnimation();
      offset.stopAnimation();
    };
  }, [displayedEntry, offset, opacity, viewerId]);

  if (!displayedEntry || displayedEntry.event.type === 'game_ended') return null;
  const humanAction = getViewEventActorId(displayedEntry.event) === viewerId;
  return (
    <Animated.View style={[styles.animated, { opacity, transform: [{ translateY: offset }] }]}>
      <GlassPanel
        style={[styles.panel, humanAction && styles.humanPanel]}
        contentStyle={styles.content}
        onPress={onPress}
      >
        <GameEventContent entry={displayedEntry} view={view} viewerId={viewerId} />
        <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textMuted} />
      </GlassPanel>
    </Animated.View>
  );
}

export function GameEventContent({
  entry,
  view,
  viewerId,
}: {
  entry: FeedEntry;
  view: PlayerView;
  viewerId: string;
}) {
  const { t } = useTranslation();
  const event = entry.event;
  const actorName = (id: string) =>
    id === viewerId
      ? t('ui.yourself')
      : view.players.find((player) => player.id === id)?.name ?? t('ui.humanPlayer');
  const targetName = (id?: string) =>
    id ? actorName(id) : t('gameFeed.anotherPlayer');

  if (event.type === 'played') {
    const cardName = playedCardName(event.card, t);
    const subtitle = event.sheshWindow
      ? t('gameFeed.downToOneCard', { actor: actorName(event.actorId) })
      : playedEffectText(event, viewerId, targetName, t);
    return (
      <View style={styles.playedRow}>
        <CardFace card={event.card} lang={t('gameFeed.locale')} width={38} />
        <View style={styles.copy}>
          <Text numberOfLines={1} style={styles.title}>
            {event.actorId === viewerId
              ? t('gameFeed.youPlayed', { card: cardName })
              : t('gameFeed.played', { actor: actorName(event.actorId), card: cardName })}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.subtitle,
              (event.targetId === viewerId && (event.effect === 'skip' || event.effect === 'draw2')) &&
                styles.emphasis,
            ]}
          >
            {subtitle}
          </Text>
        </View>
      </View>
    );
  }

  const message = otherEventText(event, viewerId, actorName, targetName, t);
  const isPenalty = event.type === 'viewer_penalty' ||
    (event.type === 'riddle_result' && !event.correct && event.answerPlayerId === viewerId);
  const isShesh = event.type === 'shesh_window';
  return (
    <View style={styles.otherRow}>
      <MaterialCommunityIcons
        name={eventIcon(event)}
        size={21}
        color={isPenalty ? colors.danger : isShesh ? colors.gold : colors.accent}
      />
      <Text numberOfLines={2} style={[styles.title, isPenalty && styles.penaltyText, isShesh && styles.emphasis]}>
        {message}
      </Text>
      {event.type === 'color_chosen' ? (
        <View style={[styles.colorDot, { backgroundColor: COLOR_META[event.color].hex }]} />
      ) : null}
    </View>
  );
}

function playedCardName(
  card: Card,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (card.kind === 'number') {
    return t('cards.numberCard', { color: t(`cards.${card.color}`), value: card.value });
  }
  const actionKey =
    card.kind === 'action' && card.action === 'draw2'
      ? 'cardNameDraw2'
      : card.kind === 'action' && card.action === 'skip'
        ? 'cardNameSkip'
        : card.kind === 'action' && card.action === 'reverse'
          ? 'cardNameReverse'
          : card.kind === 'wild' && card.action === 'handswap'
            ? 'cardNameHandSwap'
            : card.kind === 'wild' && card.action === 'storm'
              ? 'cardNameStorm'
              : 'cardNameRiddle';
  return t(`gameFeed.${actionKey}`);
}

function playedEffectText(
  event: Extract<ViewEvent, { type: 'played' }>,
  viewerId: string,
  targetName: (id?: string) => string,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  switch (event.effect) {
    case 'number':
      return t(`cards.${event.card.kind === 'number' ? event.card.color : 'wild'}`);
    case 'skip':
      return event.targetId === viewerId
        ? t('gameFeed.youAreSkipped')
        : t('gameFeed.skippedBy', { target: targetName(event.targetId) });
    case 'reverse':
      return t(
        event.directionFlipped
          ? 'gameFeed.directionReversed'
          : 'gameFeed.directionUnchanged',
      );
    case 'draw2':
      return event.targetId === viewerId
        ? t('gameFeed.youDrawCards', { count: 2 })
        : t('gameFeed.targetDrawCards', { target: targetName(event.targetId), count: 2 });
    case 'handswap':
      return t('gameFeed.choosingTarget');
    case 'storm':
      return t('gameFeed.stormPlayed');
    case 'riddle':
      return event.targetId
        ? t('gameFeed.riddleFor', { target: targetName(event.targetId) })
        : t('gameFeed.riddleComing');
  }
}

function otherEventText(
  event: Exclude<ViewEvent, { type: 'played' | 'sync' }>,
  viewerId: string,
  actorName: (id: string) => string,
  targetName: (id?: string) => string,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  switch (event.type) {
    case 'drew':
      return event.actorId === viewerId
        ? t('gameFeed.youDrewCard')
        : t('gameFeed.drewCard', { actor: actorName(event.actorId) });
    case 'turn_changed':
      return event.actorId === viewerId
        ? t('gameFeed.yourTurn')
        : t('gameFeed.turnChanged', { actor: actorName(event.actorId) });
    case 'color_chosen':
      if (event.riddleTargetId) {
        return event.actorId === viewerId
          ? t('gameFeed.youChoseColorAndRiddle', {
              color: t(`cards.${event.color}`),
              target: targetName(event.riddleTargetId),
            })
          : t('gameFeed.choseColorAndRiddle', {
              actor: actorName(event.actorId),
              color: t(`cards.${event.color}`),
              target: targetName(event.riddleTargetId),
            });
      }
      return event.actorId === viewerId
        ? t('gameFeed.youChoseColor', { color: t(`cards.${event.color}`) })
        : t('gameFeed.choseColor', {
            actor: actorName(event.actorId),
            color: t(`cards.${event.color}`),
          });
    case 'handswap_resolved':
      return t('gameFeed.handSwapResolved');
    case 'storm_resolved':
      return t('gameFeed.stormResolved');
    case 'riddle_result':
      if (event.answerPlayerId === viewerId) {
        return event.correct
          ? t('gameFeed.youAnsweredCorrectly')
          : t('gameFeed.youAnsweredWrong');
      }
      return event.correct
        ? t('gameFeed.answeredCorrectly', { actor: actorName(event.answerPlayerId) })
        : t('gameFeed.answeredWrong', { actor: actorName(event.answerPlayerId) });
    case 'shesh_window':
      return event.playerId === viewerId
        ? t('gameFeed.youDownToOneCard')
        : t('gameFeed.downToOneCard', { actor: actorName(event.playerId) });
    case 'shesh_closed':
      if (event.playerId === viewerId) {
        return event.caught ? t('gameFeed.youCaught') : t('gameFeed.youAnnouncedShesh');
      }
      return event.caught
        ? t('gameFeed.wasCaught', { actor: actorName(event.playerId) })
        : t('gameFeed.announcedShesh', { actor: actorName(event.playerId) });
    case 'viewer_penalty':
      return t('gameFeed.drewPenalty', { count: event.cards });
    case 'game_ended':
      return event.winnerId === viewerId
        ? t('gameFeed.youWon')
        : t('online.playerWon', { name: targetName(event.winnerId) });
  }
}

function eventIcon(
  event: Exclude<ViewEvent, { type: 'played' | 'sync' }>,
): React.ComponentProps<typeof MaterialCommunityIcons>['name'] {
  switch (event.type) {
    case 'drew':
    case 'viewer_penalty':
      return 'cards-outline';
    case 'turn_changed':
      return 'account-arrow-right-outline';
    case 'color_chosen':
      return 'palette-outline';
    case 'handswap_resolved':
      return 'swap-horizontal';
    case 'storm_resolved':
      return 'weather-lightning';
    case 'riddle_result':
      return 'lightbulb-outline';
    case 'shesh_window':
    case 'shesh_closed':
      return 'alert-circle-outline';
    case 'game_ended':
      return 'trophy-outline';
  }
}

const styles = StyleSheet.create({
  animated: { width: '100%' },
  panel: { width: '100%' },
  humanPanel: { borderColor: colors.gold, backgroundColor: 'rgba(242,193,78,0.12)' },
  content: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  playedRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  copy: { flex: 1 },
  title: {
    flexShrink: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamilyBnBold,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamilyBn,
    fontSize: 10,
    marginTop: 2,
  },
  otherRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  emphasis: { color: colors.gold },
  penaltyText: { color: '#FF8D89' },
  colorDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: '#FFFFFF' },
});
