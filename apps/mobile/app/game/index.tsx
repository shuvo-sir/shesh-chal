import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { hasAnyLegalMove } from '@shesh-chal/engine';
import { useGameStore } from '../../src/state/gameStore';
import { useSettingsStore } from '../../src/state/settingsStore';
import { useProfileStore } from '../../src/state/profileStore';
import { OpponentSeat } from '../../src/components/game/OpponentSeat';
import { DrawDiscardPile } from '../../src/components/game/DrawDiscardPile';
import { CardHand } from '../../src/components/card/CardHand';
import { ColorPickerModal } from '../../src/components/game/ColorPickerModal';
import { HandSwapPickerModal } from '../../src/components/game/HandSwapPickerModal';
import { StormSelectorModal } from '../../src/components/game/StormSelectorModal';
import { RiddleModal } from '../../src/components/game/RiddleModal';
import { SheshOverlay } from '../../src/components/game/SheshOverlay';
import { ResultOverlay } from '../../src/components/game/ResultOverlay';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';

export default function GameScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const state = useGameStore((store) => store.state);
  const humanPlayerId = useGameStore((store) => store.humanPlayerId);
  const apply = useGameStore((store) => store.apply);
  const startNewGame = useGameStore((store) => store.startNewGame);
  const settings = useSettingsStore();
  const matchReward = useProfileStore((store) => store.matchReward);

  useEffect(() => {
    if (!state) {
      startNewGame('practice', settings.botCount, settings.difficulty);
    }
  }, []);

  if (!state) {
    return (
      <View style={styles.center}>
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
        <Text style={{ color: colors.textPrimary }}>
          {lang === 'bn' ? 'লোড হচ্ছে…' : 'Loading…'}
        </Text>
      </View>
    );
  }

  const isMyTurn = currentPlayer.id === humanPlayerId;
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.turnLabel}>
          {isMyTurn
            ? t('game.yourTurn')
            : lang === 'bn'
              ? `${currentPlayer.name}-এর পালা`
              : `${currentPlayer.name}'s turn`}
        </Text>
        <Text style={styles.directionLabel}>
          {state.direction === 1 ? '→' : '←'}
        </Text>
      </View>
      <View style={styles.difficultyBadge}>
        <Text style={styles.difficultyText}>
          {state.players.length - 1} bots · {useGameStore.getState().difficulty}
        </Text>
      </View>
      <View style={styles.opponents}>
        {opponents.map((opponent) => (
          <OpponentSeat
            key={opponent.id}
            player={opponent}
            isCurrent={currentPlayer.id === opponent.id}
          />
        ))}
      </View>
      <View style={styles.tableArea}>
        <DrawDiscardPile
          drawCount={state.drawPile.length}
          topDiscard={topDiscard}
          activeColor={state.activeColor}
          canDraw={canDraw}
          lang={lang}
          onDraw={() =>
            apply({ type: 'DRAW_CARD', playerId: humanPlayerId })
          }
        />
        {canPassAfterDraw && (
          <Text
            style={styles.passHint}
            onPress={() =>
              apply({ type: 'PASS_TURN', playerId: humanPlayerId })
            }
          >
            {t('game.pass')} →
          </Text>
        )}
      </View>
      <View style={styles.spacer} />
      <CardHand
        cards={me.hand}
        topDiscard={topDiscard}
        activeColor={state.activeColor}
        canPlay={canPlay}
        lang={lang}
        onPlay={(card) =>
          apply({
            type: 'PLAY_CARD',
            playerId: humanPlayerId,
            cardId: card.id,
          })
        }
      />
      {isColorChooser && (
        <ColorPickerModal
          lang={lang}
          onChoose={(color) =>
            apply({ type: 'CHOOSE_COLOR', playerId: humanPlayerId, color })
          }
        />
      )}
      {isHandSwapChooser && (
        <HandSwapPickerModal
          lang={lang}
          players={opponents}
          onChoose={(targetId) =>
            apply({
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
            apply({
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
            apply({
              type: 'ANSWER_RIDDLE',
              playerId: humanPlayerId,
              optionIndex,
            })
          }
          onTimeout={() =>
            apply({
              type: 'TIMEOUT',
              playerId: humanPlayerId,
              phase: 'awaiting_riddle_answer',
            })
          }
        />
      )}
      {isSheshPlayer && (
        <SheshOverlay
          lang={lang}
          mode="announce"
          onAction={() =>
            apply({ type: 'ANNOUNCE_SHESH', playerId: humanPlayerId })
          }
        />
      )}
      {catchableBot && (
        <SheshOverlay
          lang={lang}
          mode="catch"
          targetName={catchableBot.name}
          onAction={() =>
            apply({
              type: 'CATCH_SHESH',
              playerId: humanPlayerId,
              targetPlayerId: catchableBot.id,
            })
          }
        />
      )}
      {state.phase === 'ended' && (
        <ResultOverlay
          lang={lang}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgDeep, paddingTop: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  turnLabel: { color: colors.textPrimary, fontFamily: typography.fontFamilyBnBold, fontWeight: '700', fontSize: typography.sizes.md },
  directionLabel: { color: colors.accent, fontSize: typography.sizes.lg, fontWeight: '700' },
  difficultyBadge: { alignItems: 'center', paddingVertical: spacing.xs },
  difficultyText: { color: colors.textMuted, fontSize: typography.sizes.xs, fontFamily: typography.fontFamilyEn, textTransform: 'uppercase', letterSpacing: 1 },
  opponents: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  tableArea: { alignItems: 'center', paddingVertical: spacing.xl },
  passHint: { marginTop: spacing.md, color: colors.accent, fontFamily: typography.fontFamilyBnBold, fontSize: typography.sizes.md, fontWeight: '700' },
  spacer: { flex: 1 },
});
