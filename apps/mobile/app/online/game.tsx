import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TFunction } from 'i18next';
import { COLORS, COLOR_META, type Card } from '@shesh-chal/shared';
import { isCardLegal } from '@shesh-chal/engine';
import type { GameAction, PlayerView } from '@shesh-chal/engine';
import { CardHandItem } from '../../src/components/card/CardHand';
import { CardFace } from '../../src/components/card/CardFace';
import { CardTooltipModal } from '../../src/components/game/CardTooltipModal';
import { GoalBanner } from '../../src/components/game/GoalBanner';
import { PlayRequirementsHint } from '../../src/components/game/PlayRequirementsHint';
import { OpponentSeat } from '../../src/components/game/OpponentSeat';
import { DirectionBadge } from '../../src/components/game/DirectionBadge';
import { GameEventBanner } from '../../src/components/game/GameEventBanner';
import { GameEventLogModal } from '../../src/components/game/GameEventLogModal';
import { ResultOverlay } from '../../src/components/game/ResultOverlay';
import { TableBackground } from '../../src/components/game/TableBackground';
import { Toast } from '../../src/components/game/Toast';
import { RIDDLES } from '../../src/data/riddles';
import { useResponsive } from '../../src/hooks/useResponsive';
import { getViewEventActorId, useGameEventFeed } from '../../src/hooks/useGameEventFeed';
import { triggerFeedback } from '../../src/services/feedback';
import { useOnlineGameStore } from '../../src/state/onlineGameStore';
import { useRoomStore } from '../../src/state/roomStore';
import { useProfileStore } from '../../src/state/profileStore';
import { getIllegalCardMessage } from '../../src/utils/cardLabels';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function OnlineGameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ gameId?: string }>();
  const roomGameId = useRoomStore((state) => state.gameId);
  const subscribe = useOnlineGameStore((state) => state.subscribe);
  const view = useOnlineGameStore((state) => state.view);
  const myId = useOnlineGameStore((state) => state.myId);
  const error = useOnlineGameStore((state) => state.error);
  const busy = useOnlineGameStore((state) => state.busy);
  const send = useOnlineGameStore((state) => state.send);
  const leaveGame = useOnlineGameStore((state) => state.leave);
  const leaveRoom = useRoomStore((state) => state.leave);
  const startPresence = useRoomStore((state) => state.startPresence);
  const stopPresence = useRoomStore((state) => state.stopPresence);
  const matchReward = useOnlineGameStore((state) => state.matchReward);
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const lang = i18n.language;
  const { width, horizontalPadding, cardWidth, handLayoutFor, isLandscape } = useResponsive();
  const [toast, setToast] = useState<string | null>(null);
  const [toastDuration, setToastDuration] = useState(1800);
  const [tooltipCard, setTooltipCard] = useState<Card | null>(null);
  const [eventLogVisible, setEventLogVisible] = useState(false);
  const gameId = params.gameId ?? roomGameId;
  const eventFeed = useGameEventFeed(view, myId ?? '', gameId ?? '');
  const dismissToast = useCallback(() => {
    setToast(null);
    setToastDuration(1800);
  }, []);

  useEffect(() => {
    if (gameId) void subscribe(gameId);
  }, [gameId, subscribe]);

  useEffect(() => {
    if (!gameId) return;
    void startPresence();
    return () => {
      void stopPresence();
    };
  }, [gameId, startPresence, stopPresence]);

  useEffect(() => {
    if (view?.phase !== 'ended') return;
    const timer = setTimeout(() => {
      void useProfileStore.getState().refreshProfile();
      void useProfileStore.getState().refreshAchievements();
      void useProfileStore.getState().refreshHistory();
      void useProfileStore.getState().refreshDaily();
    }, 500);
    return () => clearTimeout(timer);
  }, [view?.phase]);

  useEffect(() => {
    if (!myId || !view) return;
    if (
      view.phase === 'awaiting_riddle_answer' &&
      view.pending.riddle?.answerPlayerId === myId &&
      !view.pending.riddle.answered
    ) {
      const timer = setTimeout(() => {
        void send({
          type: 'TIMEOUT',
          playerId: myId,
          phase: 'awaiting_riddle_answer',
        });
      }, view.settings.riddleTimerMs);
      return () => clearTimeout(timer);
    }
    if (
      view.phase === 'shesh_window' &&
      view.pending.shesh?.playerId === myId &&
      !view.pending.shesh.announced &&
      !view.pending.shesh.caught
    ) {
      const timer = setTimeout(() => {
        void send({
          type: 'TIMEOUT',
          playerId: myId,
          phase: 'shesh_window',
        });
      }, view.settings.sheshWindowMs);
      return () => clearTimeout(timer);
    }
  }, [gameId, myId, send, view]);

  useEffect(() => {
    if (!error) return;
    const normalized = error.toUpperCase();
    const message = normalized.includes('NOT_YOUR_TURN')
      ? t('game.notYourTurn')
      : normalized.includes('CARD_NOT_LEGAL') ||
          normalized.includes('INVALID_MOVE')
        ? t('online.invalidMove')
        : normalized.includes('CANNOT_DRAW_WHEN_LEGAL_MOVE_EXISTS')
          ? t('game.drawBeforePass')
          : t('online.error');
    setToastDuration(1800);
    setToast(message);
  }, [error, t]);

  const me = view?.players.find((player) => player.id === myId);
  const current = view?.players[view.currentPlayerIndex];
  const topDiscard = view?.discardPile[view.discardPile.length - 1];
  const canPlay = Boolean(view && me && current?.id === myId && view.phase === 'playing' && topDiscard);
  const legalCards = useMemo(
    () => new Set(me && topDiscard && view ? me.hand.filter((card) => isCardLegal(card, topDiscard, view.activeColor)).map((card) => card.id) : []),
    [me, topDiscard, view],
  );

  const act = (action: GameAction) => {
    if (!myId) {
      setToast(t('game.somethingWentWrong'));
      return;
    }
    void send(action);
  };

  const play = (card: Card) => {
    if (!myId) {
      setToast(t('game.somethingWentWrong'));
      return;
    }
    if (!legalCards.has(card.id)) {
      setToast(t('online.invalidMove'));
      return;
    }
    act({ type: 'PLAY_CARD', playerId: myId, cardId: card.id });
  };

  if (!view || !me || !myId) {
    return (
      <View style={styles.center}>
        {error ? (
          <Text style={styles.error}>{t('online.error')}</Text>
        ) : (
          <ActivityIndicator size="large" color={colors.accent} />
        )}
      </View>
    );
  }

  const phase = view.phase;
  const pending = view.pending;
  const waitingForColor = phase === 'awaiting_color' && pending.color?.chooserId === myId;
  const waitingForSwap = phase === 'awaiting_handswap_target' && pending.handSwap?.chooserId === myId;
  const waitingForStorm = phase === 'awaiting_storm' && pending.storm?.canSelect.includes(myId) && !pending.storm.selected[myId];
  const waitingForRiddle = phase === 'awaiting_riddle_answer' && pending.riddle?.answerPlayerId === myId && !pending.riddle.answered;
  const waitingForShesh = phase === 'shesh_window' && pending.shesh?.playerId === myId && !pending.shesh.announced && !pending.shesh.caught;
  const catchable = phase === 'shesh_window' && pending.shesh && pending.shesh.playerId !== myId && !pending.shesh.announced && !pending.shesh.caught;
  const otherPlayers = view.players.filter((player) => player.id !== myId);
  const columns = width < 360 ? 1 : width < 700 ? 2 : 3;
  const eventActorId = eventFeed.latest
    ? getViewEventActorId(eventFeed.latest.event)
    : undefined;

  const handLayout = handLayoutFor(
    me.hand.length,
    width - horizontalPadding * 2,
  );
  const leave = async () => {
    try {
      await leaveRoom();
      leaveGame();
      router.replace('/home');
    } catch {
      setToast(t('online.error'));
    }
  };
  const showIllegalCard = (card: Card) => {
    setToastDuration(2500);
    setToast(
      (topDiscard
        ? getIllegalCardMessage(card, topDiscard, view.activeColor, t)
        : null) ?? t('online.invalidMove'),
    );
  };

  return (
    <View style={[styles.container, { width: Math.min(width, 1000), paddingTop: Math.max(spacing.xl, insets.top + spacing.sm), paddingBottom: Math.max(spacing.xs, insets.bottom) }]}>
      <TableBackground />
      <View style={styles.header}>
        <Text style={styles.headerText}>{current?.id === myId ? t('game.yourTurn') : t('game.otherTurn', { name: current?.name ?? '' })}</Text>
        <View style={styles.headerRight}>
          <DirectionBadge direction={view.direction} />
          <Text style={styles.headerText}>{phaseLabel(phase, t)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('game.help')}
            onPress={() => router.push('/rules')}
            style={styles.helpButton}
          >
            <MaterialCommunityIcons name="help-circle-outline" size={21} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>
      <View style={[styles.feedRow, { paddingHorizontal: horizontalPadding }]}>
        <GameEventBanner
          entries={eventFeed.entries}
          view={view}
          viewerId={myId}
          onPress={() => setEventLogVisible(true)}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('gameFeed.gameLog')}
          onPress={() => setEventLogVisible(true)}
          style={styles.logButton}
        >
          <MaterialCommunityIcons name="history" size={21} color={colors.textPrimary} />
        </Pressable>
      </View>
      <View style={[styles.opponents, { paddingHorizontal: horizontalPadding }]}>
        {otherPlayers.map((player) => (
          <View key={player.id} style={[styles.opponentCell, { width: `${100 / columns}%` }]}>
            <OpponentSeat
              player={player}
              isCurrent={current?.id === player.id}
              isBot={false}
              actorPulseToken={eventActorId === player.id ? eventFeed.latest?.id : undefined}
            />
          </View>
        ))}
      </View>
      <View style={[styles.table, isLandscape && styles.tableLandscape]}>
        {topDiscard && <CardFace card={topDiscard} lang={lang} width={cardWidth} />}
        <Text style={styles.activeColor}>
          {t('game.activeColor', { color: t(`cards.${view.activeColor}`) })} · {t('game.deckCount', { count: view.drawPileCount })}
        </Text>
        {canPlay && !legalCards.size && !view.drewThisTurn && (
          <ActionButton label={t('game.draw')} disabled={busy} onPress={() => act({ type: 'DRAW_CARD', playerId: myId })} />
        )}
        {canPlay && view.drewThisTurn && <ActionButton label={t('game.pass')} disabled={busy} onPress={() => act({ type: 'PASS_TURN', playerId: myId })} />}
      </View>
      <GoalBanner handCount={me.handCount} />
      {topDiscard ? (
        <PlayRequirementsHint
          topDiscard={topDiscard}
          activeColor={view.activeColor}
          isMyTurn={current?.id === myId}
          phase={phase}
          currentPlayerName={current?.name ?? ''}
        />
      ) : null}
      {waitingForColor && (
        <View style={styles.actionPanel}>
          <Text style={styles.section}>{t('game.chooseColor')}</Text>
          <View style={styles.row}>{COLORS.map((color) => <ActionButton key={color} label={t(`cards.${color}`)} disabled={busy} color={COLOR_META[color].hex} onPress={() => act({ type: 'CHOOSE_COLOR', playerId: myId, color })} />)}</View>
        </View>
      )}
      {waitingForSwap && (
        <View style={styles.actionPanel}>
          <Text style={styles.section}>{t('game.chooseTarget')}</Text>
          {otherPlayers.map((player) => <ActionButton key={player.id} label={player.name} disabled={busy} onPress={() => act({ type: 'CHOOSE_HANDSWAP_TARGET', playerId: myId, targetId: player.id })} />)}
        </View>
      )}
      {waitingForStorm && (
        <Text style={styles.section}>{t('online.chooseStormCard')}</Text>
      )}
      {waitingForRiddle && pending.riddle && <RiddleControls view={view} myId={myId} busy={busy} lang={lang} send={act} />}
      {waitingForShesh && <ActionButton label={t('online.announceShesh')} disabled={busy} onPress={() => act({ type: 'ANNOUNCE_SHESH', playerId: myId })} />}
      {catchable && <ActionButton label={t('online.catchShesh', { name: view.players.find((p) => p.id === pending.shesh?.playerId)?.name ?? '' })} disabled={busy} onPress={() => act({ type: 'CATCH_SHESH', playerId: myId, targetPlayerId: pending.shesh!.playerId })} />}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.hand, { paddingHorizontal: horizontalPadding }]}
        style={{ maxWidth: width }}
      >
        {me.hand.map((card, index) => {
          const selectable = Boolean(canPlay || waitingForStorm);
          const legal = Boolean((canPlay && legalCards.has(card.id)) || (waitingForStorm && pending.storm?.canSelect.includes(myId)));
          return (
            <CardHandItem
              key={card.id}
              card={card}
              lang={lang}
              width={handLayout.cardWidth}
              dimmed={Boolean(canPlay && !legal)}
              playable={canPlay ? legal : undefined}
              canPlay={selectable && !busy}
              legal={legal}
              marginLeft={index > 0 ? -handLayout.overlap : 0}
              feedbackSound={waitingForStorm ? 'storm' : undefined}
              onPlay={(selected) => {
                if (waitingForStorm) {
                  act({ type: 'STORM_SELECT', playerId: myId, cardId: selected.id });
                  return;
                }
                play(selected);
              }}
              onLongPress={setTooltipCard}
              onIllegalTap={showIllegalCard}
            />
          );
        })}
      </ScrollView>
      {phase === 'ended' && (
        <ResultOverlay
          state={view}
          humanPlayerId={myId}
          xpGained={matchReward?.xpGained}
          achievements={matchReward?.achievements}
          homeLabel={t('online.leaveGame')}
          onProfile={() => router.push('/profile')}
          onHome={() => void leave()}
        />
      )}
      <GameEventLogModal
        visible={eventLogVisible}
        entries={eventFeed.entries}
        view={view}
        viewerId={myId}
        onClose={() => setEventLogVisible(false)}
      />
      {topDiscard && tooltipCard ? (
        <CardTooltipModal
          card={tooltipCard}
          activeColor={view.activeColor}
          topDiscard={topDiscard}
          lang={lang}
          onClose={() => setTooltipCard(null)}
        />
      ) : null}
      <Text style={styles.footer}>
        {t('game.cardCount', { count: me.handCount })}{busy ? ` · ${t('online.sending')}` : ''}
      </Text>
      <Toast
        message={toast}
        kind="error"
        duration={toastDuration}
        onDismiss={dismissToast}
      />
    </View>
  );
}

function ActionButton({ label, onPress, disabled, color }: { label: string; onPress: () => void; disabled: boolean; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        triggerFeedback('click', 'selection');
        onPress();
      }}
      style={[
        styles.button,
        color ? { backgroundColor: color } : null,
        disabled && styles.dim,
      ]}
    >
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

function RiddleControls({ view, myId, busy, lang, send }: { view: PlayerView; myId: string; busy: boolean; lang: string; send: (action: GameAction) => void }) {
  const { t } = useTranslation();
  const riddle = view.pending.riddle;
  if (!riddle) return null;
  const data = RIDDLES.find((item) => item.id === riddle.questionId);
  const isBengali = lang.startsWith('bn');
  const question = data
    ? isBengali
      ? data.questionBn
      : data.questionEn
    : '';
  const options = data
    ? isBengali
      ? data.optionsBn
      : data.optionsEn
    : [1, 2, 3, 4].map((count) => t('game.option', { count }));

  return (
    <View style={styles.actionPanel}>
      <Text style={styles.section}>{t('game.riddle')}</Text>
      {question ? <Text style={styles.riddleQuestion}>{question}</Text> : null}
      {options.map((text, optionIndex) => (
        <ActionButton
          key={`${riddle.questionId}-${optionIndex}`}
          label={text}
          disabled={busy}
          onPress={() =>
            send({ type: 'ANSWER_RIDDLE', playerId: myId, optionIndex })
          }
        />
      ))}
    </View>
  );
}

function phaseLabel(phase: PlayerView['phase'], t: TFunction): string {
  switch (phase) {
    case 'playing':
      return t('game.phasePlaying');
    case 'awaiting_color':
      return t('game.phaseAwaitingColor');
    case 'awaiting_handswap_target':
      return t('game.phaseAwaitingTarget');
    case 'awaiting_storm':
      return t('game.phaseAwaitingStorm');
    case 'awaiting_riddle_answer':
      return t('game.phaseAwaitingRiddle');
    case 'shesh_window':
      return t('game.phaseSheshWindow');
    case 'ended':
      return t('game.phaseEnded');
    default: {
      const exhaustive: never = phase;
      return exhaustive;
    }
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, alignSelf: 'center', backgroundColor: colors.bgDeep },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  helpButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.bgElevated },
  headerText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  feedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  logButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.bgElevated },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: spacing.xs, paddingBottom: spacing.sm },
  opponentCell: { padding: 3 },
  table: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.md },
  tableLandscape: { paddingVertical: spacing.xs },
  activeColor: { color: colors.textSecondary },
  reward: { color: colors.accent, fontWeight: '700' },
  hand: { alignItems: 'flex-end', paddingVertical: spacing.md },
  dim: { opacity: 0.45 },
  actionPanel: { alignItems: 'center', padding: spacing.sm, gap: spacing.xs },
  section: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, marginBottom: spacing.xs },
  riddleQuestion: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, textAlign: 'center', marginBottom: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  button: { minWidth: 92, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 12, margin: 3 },
  buttonText: { color: colors.textPrimary, fontSize: typography.sizes.sm, fontWeight: '700' },
  footer: { color: colors.textMuted, textAlign: 'center', padding: spacing.sm },
  error: { color: colors.danger, textAlign: 'center', padding: spacing.sm },
});
