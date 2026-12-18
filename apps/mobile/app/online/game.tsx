import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { COLORS, COLOR_META, type Card } from '@shesh-chal/shared';
import { isCardLegal } from '@shesh-chal/engine';
import type { GameAction, PlayerView } from '@shesh-chal/engine';
import { CardFace } from '../../src/components/card/CardFace';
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
  const { t } = useTranslation();
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const gameId = params.gameId ?? roomGameId;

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

  const me = view?.players.find((player) => player.id === myId);
  const current = view?.players[view.currentPlayerIndex];
  const topDiscard = view?.discardPile[view.discardPile.length - 1];
  const canPlay = Boolean(view && me && current?.id === myId && view.phase === 'playing' && topDiscard);
  const legalCards = useMemo(
    () => new Set(me && topDiscard && view ? me.hand.filter((card) => isCardLegal(card, topDiscard, view.activeColor)).map((card) => card.id) : []),
    [me, topDiscard, view],
  );

  const act = (action: GameAction) => {
    if (!myId) return;
    void send(action);
  };

  const play = (card: Card) => {
    if (!myId) return;
    setSelectedCard(card);
    act({ type: 'PLAY_CARD', playerId: myId, cardId: card.id });
  };

  if (!view || !me || !myId) {
    return (
      <View style={styles.center}>
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator size="large" color={colors.accent} />}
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>{current?.id === myId ? t('game.yourTurn') : t('game.otherTurn', { name: current?.name ?? '' })}</Text>
        <Text style={styles.headerText}>{view.direction === 1 ? '→' : '←'} · {view.phase}</Text>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.opponents}>
        {otherPlayers.map((player) => <Text key={player.id} style={styles.player}>{player.name} · {player.handCount} cards</Text>)}
      </View>
      <View style={styles.table}>
        {topDiscard && <CardFace card={topDiscard} lang="en" width={84} />}
        <Text style={styles.activeColor}>Color: {COLOR_META[view.activeColor].en} · Deck {view.drawPileCount}</Text>
        {canPlay && !legalCards.size && !view.drewThisTurn && (
          <ActionButton label={t('game.draw')} disabled={busy} onPress={() => act({ type: 'DRAW_CARD', playerId: myId })} />
        )}
        {canPlay && view.drewThisTurn && <ActionButton label={t('game.pass')} disabled={busy} onPress={() => act({ type: 'PASS_TURN', playerId: myId })} />}
      </View>
      {waitingForColor && (
        <View style={styles.actionPanel}>
          <Text style={styles.section}>{t('game.chooseColor')}</Text>
          <View style={styles.row}>{COLORS.map((color) => <ActionButton key={color} label={COLOR_META[color].en} disabled={busy} color={COLOR_META[color].hex} onPress={() => { act({ type: 'CHOOSE_COLOR', playerId: myId, color }); setSelectedCard(null); }} />)}</View>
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
      {waitingForRiddle && pending.riddle && <RiddleControls view={view} myId={myId} busy={busy} send={act} />}
      {waitingForShesh && <ActionButton label={t('online.announceShesh')} disabled={busy} onPress={() => act({ type: 'ANNOUNCE_SHESH', playerId: myId })} />}
      {catchable && <ActionButton label={t('online.catchShesh', { name: view.players.find((p) => p.id === pending.shesh?.playerId)?.name ?? '' })} disabled={busy} onPress={() => act({ type: 'CATCH_SHESH', playerId: myId, targetPlayerId: pending.shesh!.playerId })} />}
      <ScrollView horizontal contentContainerStyle={styles.hand}>
        {me.hand.map((card) => {
          const legal = Boolean((canPlay && legalCards.has(card.id)) || (waitingForStorm && pending.storm?.canSelect.includes(myId)));
          return (
            <Pressable
              key={card.id}
              disabled={!legal || busy}
              onPress={() => waitingForStorm ? act({ type: 'STORM_SELECT', playerId: myId, cardId: card.id }) : play(card)}
              style={[styles.card, !legal && styles.dim, selectedCard?.id === card.id && styles.selected]}
            >
              <CardFace card={card} lang="en" width={72} />
            </Pressable>
          );
        })}
      </ScrollView>
      {phase === 'ended' && (
        <View style={styles.actionPanel}>
          <Text style={styles.section}>
            {view.winnerId === myId
              ? t('game.win')
              : t('online.playerWon', { name: view.players.find((player) => player.id === view.winnerId)?.name ?? '' })}
          </Text>
          {matchReward && <Text style={styles.reward}>{t('progression.xpEarned', { xp: matchReward.xpGained })}</Text>}
          {matchReward?.achievements.some((code) => code !== 'daily_challenger' && code !== 'profile_customized') && (
            <Text style={styles.reward}>{t('progression.achievementUnlocked')}</Text>
          )}
          <ActionButton label={t('progression.viewProfile')} disabled={false} onPress={() => router.push('/profile')} />
          <ActionButton label={t('online.leaveGame')} disabled={false} onPress={() => { leaveGame(); void leaveRoom().then(() => router.replace('/home')).catch((cause) => useOnlineGameStore.setState({ error: String(cause) })); }} />
        </View>
      )}
      <Text style={styles.footer}>{me.handCount} cards{busy ? ' · Sending…' : ''}</Text>
    </View>
  );
}

function ActionButton({ label, onPress, disabled, color }: { label: string; onPress: () => void; disabled: boolean; color?: string }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.button, color ? { backgroundColor: color } : null, disabled && styles.dim]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

function RiddleControls({ view, myId, busy, send }: { view: PlayerView; myId: string; busy: boolean; send: (action: GameAction) => void }) {
  const { t } = useTranslation();
  const riddle = view.pending.riddle;
  if (!riddle) return null;
  const texts = {
    'q-bd-capital': ['Chittagong', 'Dhaka', 'Khulna', 'Rajshahi'],
    'q-bn-alphabet': ['11', '9', '13', '7'],
    'q-math-7x8': ['48', '56', '54', '63'],
    'q-sci-water': ['CO₂', 'H₂O', 'O₂', 'NaCl'],
    'q-geo-longest': ['Padma', 'Meghna', 'Karnaphuli', 'Brahmaputra (Jamuna)'],
  }[riddle.questionId] ?? ['Option 1', 'Option 2', 'Option 3', 'Option 4'];
  return <View style={styles.actionPanel}><Text style={styles.section}>{t('game.riddle')}</Text>{texts.map((text, optionIndex) => <ActionButton key={text} label={text} disabled={busy} onPress={() => send({ type: 'ANSWER_RIDDLE', playerId: myId, optionIndex })} />)}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep, paddingTop: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep, padding: spacing.xl },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  headerText: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.sm },
  opponents: { minHeight: 52, flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap', padding: spacing.sm },
  player: { color: colors.textSecondary, padding: spacing.xs },
  table: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  activeColor: { color: colors.textSecondary },
  reward: { color: colors.accent, fontWeight: '700' },
  hand: { alignItems: 'flex-end', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  card: { marginHorizontal: 3 },
  selected: { transform: [{ translateY: -10 }] },
  dim: { opacity: 0.45 },
  actionPanel: { alignItems: 'center', padding: spacing.sm, gap: spacing.xs },
  section: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, marginBottom: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  button: { minWidth: 92, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 12, margin: 3 },
  buttonText: { color: colors.textPrimary, fontSize: typography.sizes.sm, fontWeight: '700' },
  footer: { color: colors.textMuted, textAlign: 'center', padding: spacing.sm },
  error: { color: colors.danger, textAlign: 'center', padding: spacing.sm },
});
