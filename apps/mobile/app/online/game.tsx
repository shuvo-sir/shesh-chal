import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { COLORS, COLOR_META, type Card } from '@shesh-chal/shared';
import { isCardLegal } from '@shesh-chal/engine';
import type { GameAction, PlayerView } from '@shesh-chal/engine';
import { CardFace } from '../../src/components/card/CardFace';
import { OpponentSeat } from '../../src/components/game/OpponentSeat';
import { ResultOverlay } from '../../src/components/game/ResultOverlay';
import { TableBackground } from '../../src/components/game/TableBackground';
import { Toast } from '../../src/components/game/Toast';
import { RIDDLES } from '../../src/data/riddles';
import { useResponsive } from '../../src/hooks/useResponsive';
import { triggerFeedback } from '../../src/services/feedback';
import { useOnlineGameStore } from '../../src/state/onlineGameStore';
import { useRoomStore } from '../../src/state/roomStore';
import { useProfileStore } from '../../src/state/profileStore';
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
  const lang = i18n.language;
  const { width, horizontalPadding, cardWidth, overlapFor, isLandscape } = useResponsive();
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const gameId = params.gameId ?? roomGameId;
  const dismissToast = useCallback(() => setToast(null), []);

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
    triggerFeedback(
      card.kind === 'wild' && card.action === 'storm'
        ? 'storm'
        : card.kind === 'wild' && card.action === 'handswap'
          ? 'flip'
          : card.kind === 'action' && card.action === 'reverse'
            ? 'reverse'
            : card.kind === 'action' && card.action === 'skip'
              ? 'skip'
              : card.kind === 'wild' && card.action === 'riddle'
                ? 'click'
                : 'play',
      'medium',
    );
    setSelectedCard(card);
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

  const overlap = overlapFor(me.hand.length, width - horizontalPadding * 2);
  const leave = async () => {
    try {
      await leaveRoom();
      leaveGame();
      router.replace('/home');
    } catch {
      setToast(t('online.error'));
    }
  };

  return (
    <View style={[styles.container, { width: Math.min(width, 1000) }]}>
      <TableBackground />
      <View style={styles.header}>
        <Text style={styles.headerText}>{current?.id === myId ? t('game.yourTurn') : t('game.otherTurn', { name: current?.name ?? '' })}</Text>
        <Text
          accessibilityLabel={view.direction === 1 ? t('game.directionForward') : t('game.directionBackward')}
          style={styles.headerText}
        >
          {view.direction === 1 ? '→' : '←'} · {phaseLabel(phase, t)}
        </Text>
      </View>
      <View style={styles.opponents}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.opponentRow, { paddingHorizontal: horizontalPadding }]}
        >
          {otherPlayers.map((player) => (
            <OpponentSeat
              key={player.id}
              player={player}
              isCurrent={current?.id === player.id}
              offline={!player.connected}
            />
          ))}
        </ScrollView>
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
      {waitingForColor && (
        <View style={styles.actionPanel}>
          <Text style={styles.section}>{t('game.chooseColor')}</Text>
          <View style={styles.row}>{COLORS.map((color) => <ActionButton key={color} label={t(`cards.${color}`)} disabled={busy} color={COLOR_META[color].hex} onPress={() => { act({ type: 'CHOOSE_COLOR', playerId: myId, color }); setSelectedCard(null); }} />)}</View>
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
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityState={{ disabled: !selectable || busy }}
              disabled={!selectable || busy}
              onPress={() => {
                if (waitingForStorm) {
                  triggerFeedback('storm', 'medium');
                  act({ type: 'STORM_SELECT', playerId: myId, cardId: card.id });
                  return;
                }
                if (!legal) {
                  setToast(t('online.invalidMove'));
                  return;
                }
                play(card);
              }}
              style={[
                styles.card,
                index > 0 && { marginLeft: -overlap },
                selectedCard?.id === card.id && styles.selected,
              ]}
            >
              <CardFace card={card} lang={lang} width={cardWidth} dimmed={!legal} />
            </Pressable>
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
      <Text style={styles.footer}>
        {t('game.cardCount', { count: me.handCount })}{busy ? ` · ${t('online.sending')}` : ''}
      </Text>
      <Toast message={toast} kind="error" onDismiss={dismissToast} />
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
  container: { flex: 1, alignSelf: 'center', backgroundColor: colors.bgDeep, paddingTop: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  headerText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  opponents: { minHeight: 52 },
  opponentRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  table: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.md },
  tableLandscape: { paddingVertical: spacing.xs },
  activeColor: { color: colors.textSecondary },
  reward: { color: colors.accent, fontWeight: '700' },
  hand: { alignItems: 'flex-end', paddingVertical: spacing.md },
  card: {},
  selected: { transform: [{ translateY: -10 }] },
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
