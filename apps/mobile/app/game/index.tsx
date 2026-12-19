import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getPlayerView, hasAnyLegalMove } from '@shesh-chal/engine';
import type { GameAction } from '@shesh-chal/engine';
import type { Card } from '@shesh-chal/shared';
import { useGameStore } from '../../src/state/gameStore';
import { useSettingsStore } from '../../src/state/settingsStore';
import { useTutorialStore } from '../../src/state/tutorialStore';
import { useProfileStore } from '../../src/state/profileStore';
import { OpponentSeat } from '../../src/components/game/OpponentSeat';
import { DirectionBadge } from '../../src/components/game/DirectionBadge';
import { GameEventBanner } from '../../src/components/game/GameEventBanner';
import { GameEventLogModal } from '../../src/components/game/GameEventLogModal';
import { GoalBanner } from '../../src/components/game/GoalBanner';
import { PlayRequirementsHint } from '../../src/components/game/PlayRequirementsHint';
import { CoachCard } from '../../src/components/game/CoachCard';
import { CardTooltipModal } from '../../src/components/game/CardTooltipModal';
import { DrawDiscardPile } from '../../src/components/game/DrawDiscardPile';
import { CardHand } from '../../src/components/card/CardHand';
import { ColorPickerModal } from '../../src/components/game/ColorPickerModal';
import { HandSwapPickerModal } from '../../src/components/game/HandSwapPickerModal';
import { StormSelectorModal } from '../../src/components/game/StormSelectorModal';
import { RiddleModal } from '../../src/components/game/RiddleModal';
import { SheshOverlay } from '../../src/components/game/SheshOverlay';
import { ResultOverlay } from '../../src/components/game/ResultOverlay';
import { TableBackground } from '../../src/components/game/TableBackground';
import { Toast } from '../../src/components/game/Toast';
import { useResponsive } from '../../src/hooks/useResponsive';
import { getViewEventActorId, useGameEventFeed } from '../../src/hooks/useGameEventFeed';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import { getIllegalCardMessage } from '../../src/utils/cardLabels';

export default function GameScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const lang = i18n.language;
  const { width, isLandscape, horizontalPadding } = useResponsive();
  const [toast, setToast] = useState<string | null>(null);
  const [toastDuration, setToastDuration] = useState(1800);
  const [tooltipCard, setTooltipCard] = useState<Card | null>(null);
  const state = useGameStore((store) => store.state);
  const humanPlayerId = useGameStore((store) => store.humanPlayerId);
  const view = useMemo(
    () => state && humanPlayerId ? getPlayerView(state, humanPlayerId) : null,
    [humanPlayerId, state],
  );
  const [eventLogVisible, setEventLogVisible] = useState(false);
  const eventFeed = useGameEventFeed(
    view,
    humanPlayerId ?? '',
    state?.gameId ?? '',
  );
  const botDifficulty = useGameStore((store) => store.difficulty);
  const apply = useGameStore((store) => store.apply);
  const startNewGame = useGameStore((store) => store.startNewGame);
  const settings = useSettingsStore();
  const coachMode = useTutorialStore((store) => store.coachMode);
  const setCoachMode = useTutorialStore((store) => store.setCoachMode);
  const matchReward = useProfileStore((store) => store.matchReward);
  const runAction = useCallback(
    (action: GameAction) => {
      const result = apply(action);
      if (!result.ok) {
        const message =
          result.error === 'CARD_NOT_LEGAL'
            ? t('game.cardNotPlayable')
            : result.error === 'NOT_YOUR_TURN'
              ? t('game.notYourTurn')
              : result.error === 'CANNOT_DRAW_WHEN_LEGAL_MOVE_EXISTS'
                ? t('game.drawBeforePass')
                : t('game.somethingWentWrong');
        setToastDuration(1800);
        setToast(message);
        return;
      }
      setToast(null);
    },
    [apply, t],
  );
  const dismissToast = useCallback(() => {
    setToast(null);
    setToastDuration(1800);
  }, []);

  useEffect(() => {
    if (!state) {
      startNewGame('practice', settings.botCount, settings.difficulty);
    }
  }, []);

  useEffect(() => {
    if (state?.phase === 'ended' && coachMode) setCoachMode(false);
  }, [coachMode, setCoachMode, state?.phase]);

  if (!state) {
    return (
      <View style={styles.center}>
        <TableBackground />
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const me = state.players.find((player) => player.id === humanPlayerId);
  const opponents = state.players.filter((player) => player.id !== humanPlayerId);
  const topDiscard = state.discardPile[state.discardPile.length - 1];
  const currentPlayer = state.players[state.currentPlayerIndex];
  if (!me || !topDiscard || !currentPlayer) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textPrimary }}>{t('common.loading')}</Text>
      </View>
    );
  }

  const isMyTurn = currentPlayer.id === humanPlayerId;
  const columns = width < 360 ? 1 : width < 700 ? 2 : 3;
  const eventActorId = eventFeed.latest
    ? getViewEventActorId(eventFeed.latest.event)
    : undefined;
  const canPlay = isMyTurn && state.phase === 'playing';
  const legalMovesExist = hasAnyLegalMove(
    me.hand,
    topDiscard,
    state.activeColor,
  );
  const canDraw = canPlay && !legalMovesExist;
  const canPassAfterDraw =
    isMyTurn && state.phase === 'playing' && state.drewThisTurn;
  const isColorChooser =
    state.phase === 'awaiting_color' &&
    state.pending.color?.chooserId === humanPlayerId;
  const isHandSwapChooser =
    state.phase === 'awaiting_handswap_target' &&
    state.pending.handSwap?.chooserId === humanPlayerId;
  const isStormSelector =
    state.phase === 'awaiting_storm' &&
    state.pending.storm?.canSelect.includes(humanPlayerId) === true &&
    state.pending.storm?.selected[humanPlayerId] === undefined;
  const isRiddleAnswerer =
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle?.answerPlayerId === humanPlayerId &&
    !state.pending.riddle.answered;
  const isSheshPlayer =
    state.phase === 'shesh_window' &&
    state.pending.shesh?.playerId === humanPlayerId &&
    !state.pending.shesh.announced &&
    !state.pending.shesh.caught;
  const catchableBot =
    state.phase === 'shesh_window' &&
    state.pending.shesh &&
    state.pending.shesh.playerId !== humanPlayerId &&
    !state.pending.shesh.announced &&
    !state.pending.shesh.caught
      ? state.players.find(
          (player) => player.id === state.pending.shesh?.playerId,
        )
      : undefined;

  return (
    <View style={[styles.container, { width: Math.min(width, 1000), paddingTop: Math.max(spacing.xl, insets.top + spacing.sm) }]}>
      <TableBackground />
      <View style={styles.header}>
        <Text style={styles.turnLabel}>
          {isMyTurn
            ? t('game.yourTurn')
            : t('game.otherTurn', { name: currentPlayer.name })}
        </Text>
        <View style={styles.headerActions}>
          <DirectionBadge direction={state.direction} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('game.help')}
            onPress={() => router.push('/rules')}
            style={styles.helpButton}
          >
            <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>
      <View style={styles.difficultyBadge}>
        <Text style={styles.difficultyText}>
          {t('game.bots', {
            count: state.players.length - 1,
            difficulty: t(`settings.${useGameStore.getState().difficulty}`),
          })}
        </Text>
      </View>
      {coachMode ? (
        <CoachCard
          state={state}
          viewerId={humanPlayerId}
          hasLegalMove={legalMovesExist}
          activeColor={state.activeColor}
          topDiscard={topDiscard}
          onSkip={() => setCoachMode(false)}
        />
      ) : null}
      <View style={[styles.feedRow, { paddingHorizontal: horizontalPadding }]}>
        {view ? (
          <GameEventBanner
            entries={eventFeed.entries}
            view={view}
            viewerId={humanPlayerId}
            onPress={() => setEventLogVisible(true)}
          />
        ) : null}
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
        {opponents.map((opponent) => (
          <View key={opponent.id} style={[styles.opponentCell, { width: `${100 / columns}%` }]}>
            <OpponentSeat
              player={opponent}
              isCurrent={currentPlayer.id === opponent.id}
              isBot={opponent.id.startsWith('bot')}
              difficulty={botDifficulty}
              actorPulseToken={eventActorId === opponent.id ? eventFeed.latest?.id : undefined}
            />
          </View>
        ))}
      </View>
      <View
        style={[
          styles.tableArea,
          isLandscape && styles.tableAreaLandscape,
        ]}
      >
        <DrawDiscardPile
          drawCount={state.drawPile.length}
          topDiscard={topDiscard}
          activeColor={state.activeColor}
          canDraw={canDraw}
          lang={lang}
          onDraw={() => runAction({ type: 'DRAW_CARD', playerId: humanPlayerId })}
        />
        {canPassAfterDraw && (
          <Pressable
            accessibilityRole="button"
            style={styles.passHint}
            onPress={() => runAction({ type: 'PASS_TURN', playerId: humanPlayerId })}
          >
            <Text style={styles.passText}>{t('game.pass')} →</Text>
          </Pressable>
        )}
      </View>
      <GoalBanner handCount={me.hand.length} />
      <PlayRequirementsHint
        topDiscard={topDiscard}
        activeColor={state.activeColor}
        isMyTurn={isMyTurn}
        phase={state.phase}
        currentPlayerName={currentPlayer.name}
      />
      <View style={styles.spacer} />
      <CardHand
        cards={me.hand}
        topDiscard={topDiscard}
        activeColor={state.activeColor}
        canPlay={canPlay}
        lang={lang}
        onPlay={(card) => {
          runAction({
            type: 'PLAY_CARD',
            playerId: humanPlayerId,
            cardId: card.id,
          });
        }}
        onLongPress={setTooltipCard}
        onIllegalTap={(card) => {
          setToastDuration(2500);
          setToast(
            getIllegalCardMessage(card, topDiscard, state.activeColor, t) ??
              t('game.cardNotPlayable'),
          );
        }}
      />
      {isColorChooser && (
        <ColorPickerModal
          onChoose={(color) =>
            runAction({ type: 'CHOOSE_COLOR', playerId: humanPlayerId, color })
          }
        />
      )}
      {isHandSwapChooser && (
        <HandSwapPickerModal
          players={opponents}
          onChoose={(targetId) =>
            runAction({
              type: 'CHOOSE_HANDSWAP_TARGET',
              playerId: humanPlayerId,
              targetId,
            })
          }
        />
      )}
      {isStormSelector && (
        <StormSelectorModal
          lang={lang}
          hand={me.hand}
          onSelect={(cardId) =>
            runAction({
              type: 'STORM_SELECT',
              playerId: humanPlayerId,
              cardId,
            })
          }
        />
      )}
      {isRiddleAnswerer && state.pending.riddle && (
        <RiddleModal
          lang={lang}
          riddle={state.pending.riddle}
          onAnswer={(optionIndex) =>
            runAction({
              type: 'ANSWER_RIDDLE',
              playerId: humanPlayerId,
              optionIndex,
            })
          }
          onTimeout={() =>
            runAction({
              type: 'TIMEOUT',
              playerId: humanPlayerId,
              phase: 'awaiting_riddle_answer',
            })
          }
        />
      )}
      {isSheshPlayer && (
        <SheshOverlay
          mode="announce"
          onAction={() =>
            runAction({ type: 'ANNOUNCE_SHESH', playerId: humanPlayerId })
          }
        />
      )}
      {catchableBot && (
        <SheshOverlay
          mode="catch"
          targetName={catchableBot.name}
          onAction={() =>
            runAction({
              type: 'CATCH_SHESH',
              playerId: humanPlayerId,
              targetPlayerId: catchableBot.id,
            })
          }
        />
      )}
      {state.phase === 'ended' && (
        <ResultOverlay
          state={state}
          humanPlayerId={humanPlayerId}
          onPlayAgain={() => {
            const difficulty = useGameStore.getState().difficulty;
            startNewGame('practice', settings.botCount, difficulty);
          }}
          onHome={() => {
            useGameStore.getState().reset();
            router.replace('/home');
          }}
          xpGained={matchReward?.xpGained}
          achievements={matchReward?.achievements}
          onProfile={() => router.push('/profile')}
        />
      )}
      {view ? (
        <GameEventLogModal
          visible={eventLogVisible}
          entries={eventFeed.entries}
          view={view}
          viewerId={humanPlayerId}
          onClose={() => setEventLogVisible(false)}
        />
      ) : null}
      {tooltipCard ? (
        <CardTooltipModal
          card={tooltipCard}
          activeColor={state.activeColor}
          topDiscard={topDiscard}
          lang={lang}
          onClose={() => setTooltipCard(null)}
        />
      ) : null}
      <Toast
        message={toast}
        kind="error"
        duration={toastDuration}
        onDismiss={dismissToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignSelf: 'center', backgroundColor: colors.bgDeep },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  helpButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.bgElevated },
  turnLabel: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  difficultyBadge: { alignItems: 'center', paddingVertical: spacing.xs },
  difficultyText: { color: colors.textMuted, fontSize: typography.sizes.xs, fontFamily: typography.fontFamilyEn, textTransform: 'uppercase', letterSpacing: 1 },
  feedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  logButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.bgElevated },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: spacing.xs, paddingBottom: spacing.sm },
  opponentCell: { padding: 3 },
  tableArea: { alignItems: 'center', paddingVertical: spacing.xl },
  tableAreaLandscape: { paddingVertical: spacing.sm },
  passHint: { marginTop: spacing.md, backgroundColor: colors.bgElevated, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: 999 },
  passText: { color: colors.accent, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  spacer: { flex: 1 },
});
