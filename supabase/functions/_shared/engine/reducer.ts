import {
  COLORS,
  type Card,
  type CardColor,
  type WildKind,
} from '../shared/index.ts';
import { createDeck, shuffleDeck, type Rng } from './deck.ts';
import { hasAnyLegalMove, isCardLegal } from './legal.ts';
import {
  DEFAULT_RIDDLE_PROVIDER,
  DEFAULT_SETTINGS,
  type ActionContext,
  type ActionResult,
  type CreateGameConfig,
  type GameAction,
  type GameState,
  type PendingStorm,
  type PlayerState,
} from './state.ts';

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;

function getPlayer(state: GameState, playerId: string): PlayerState | undefined {
  return state.players.find((player) => player.id === playerId);
}

function getPlayerIndex(state: GameState, playerId: string): number {
  return state.players.findIndex((player) => player.id === playerId);
}

function topDiscard(state: GameState): Card {
  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) throw new Error('discardPile is empty');
  return top;
}

function currentPlayer(state: GameState): PlayerState {
  const player = state.players[state.currentPlayerIndex];
  if (!player) throw new Error('Invalid currentPlayerIndex');
  return player;
}

function computeNextIndex(
  count: number,
  fromIndex: number,
  direction: 1 | -1,
  skipCount: number,
): number {
  const steps = direction * (skipCount + 1);
  return ((fromIndex + steps) % count + count) % count;
}

function drawOne(
  state: GameState,
  rng: Rng,
): { state: GameState; card: Card | null } {
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile];

  if (drawPile.length === 0) {
    if (discardPile.length <= 1) {
      return { state, card: null };
    }
    const top = discardPile[discardPile.length - 1];
    if (!top) return { state, card: null };
    drawPile = shuffleDeck(discardPile.slice(0, -1), rng);
    discardPile = [top];
  }

  const card = drawPile.pop();
  if (!card) return { state, card: null };
  return {
    state: { ...state, drawPile, discardPile },
    card,
  };
}

function giveCards(
  state: GameState,
  playerId: string,
  count: number,
  rng: Rng,
): { state: GameState; cards: Card[] } {
  let s = state;
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    const result = drawOne(s, rng);
    if (!result.card) break;
    s = result.state;
    drawn.push(result.card);
  }
  if (drawn.length > 0) {
    s = {
      ...s,
      players: s.players.map((player) =>
        player.id === playerId
          ? { ...player, hand: [...player.hand, ...drawn] }
          : player,
      ),
    };
  }
  return { state: s, cards: drawn };
}

function finishPlay(
  state: GameState,
  playedByIndex: number,
  skipCount: number,
  directionFlipped: boolean,
): GameState {
  const playedBy = state.players[playedByIndex];
  if (!playedBy) return state;
  const newDirection: 1 | -1 = directionFlipped
    ? ((-state.direction) as 1 | -1)
    : state.direction;
  const nextIndex = computeNextIndex(
    state.players.length,
    playedByIndex,
    newDirection,
    skipCount,
  );
  const advanced: GameState = {
    ...state,
    currentPlayerIndex: nextIndex,
    direction: newDirection,
    drewThisTurn: false,
  };

  if (
    playedBy.hand.length === 1 &&
    state.settings.requiredSheshAnnouncement
  ) {
    return {
      ...advanced,
      phase: 'shesh_window',
      pending: {
        ...state.pending,
        shesh: {
          playerId: playedBy.id,
          announced: false,
          caught: false,
          skipCount,
          directionFlipped,
        },
      },
    };
  }
  if (playedBy.hand.length === 0) {
    return {
      ...advanced,
      phase: 'ended',
      winnerId: playedBy.id,
    };
  }
  return { ...advanced, phase: 'playing' };
}

export function createGame(
  config: CreateGameConfig,
  rng: Rng = Math.random,
): GameState {
  if (config.players.length < MIN_PLAYERS || config.players.length > MAX_PLAYERS) {
    throw new Error(
      `createGame: players must be between ${MIN_PLAYERS} and ${MAX_PLAYERS}`,
    );
  }

  const settings = { ...DEFAULT_SETTINGS, ...config.settings };
  const fullDeck = createDeck();
  const numberCards = fullDeck.filter((card) => card.kind === 'number');
  const nonNumberCards = fullDeck.filter((card) => card.kind !== 'number');
  const initialDiscardIndex = Math.floor(rng() * numberCards.length);
  const initialDiscard = numberCards[initialDiscardIndex];
  if (!initialDiscard || initialDiscard.kind !== 'number') {
    throw new Error('Initial discard must be a number card');
  }
  const remainingNumberCards = numberCards.filter(
    (_, index) => index !== initialDiscardIndex,
  );
  const drawPile = shuffleDeck(
    [...remainingNumberCards, ...nonNumberCards],
    rng,
  );

  let playerHands = config.players.map((player) => ({
    id: player.id,
    name: player.name,
    hand: [] as Card[],
    connected: true,
  }));
  let cursor = 0;
  for (let round = 0; round < settings.startingCards; round++) {
    for (let playerIndex = 0; playerIndex < playerHands.length; playerIndex++) {
      const card = drawPile[cursor];
      if (!card) throw new Error('Not enough cards to deal');
      playerHands = playerHands.map((player, index) =>
        index === playerIndex
          ? { ...player, hand: [...player.hand, card] }
          : player,
      );
      cursor++;
    }
  }

  return {
    gameId: config.gameId,
    roomId: config.roomId,
    mode: config.mode,
    settings,
    players: playerHands,
    currentPlayerIndex: 0,
    direction: 1,
    drawPile: drawPile.slice(cursor),
    discardPile: [initialDiscard],
    activeColor: initialDiscard.color,
    phase: 'playing',
    pending: {},
    drewThisTurn: false,
    winnerId: null,
    turnCount: 0,
    version: 1,
  };
}

export function applyAction(
  state: GameState,
  action: GameAction,
  context: ActionContext = {},
): ActionResult {
  if (state.phase === 'ended') {
    return { ok: false, error: 'GAME_ENDED' };
  }
  if (!getPlayer(state, action.playerId)) {
    return { ok: false, error: 'UNKNOWN_PLAYER' };
  }

  const rng = context.rng ?? Math.random;
  const riddleProvider =
    context.riddleProvider ?? DEFAULT_RIDDLE_PROVIDER;

  switch (action.type) {
    case 'PLAY_CARD':
      return handlePlayCard(state, action, rng, riddleProvider);
    case 'DRAW_CARD':
      return handleDrawCard(state, action, rng);
    case 'PASS_TURN':
      return handlePassTurn(state, action);
    case 'CHOOSE_COLOR':
      return handleChooseColorWithProvider(state, action, riddleProvider);
    case 'CHOOSE_HANDSWAP_TARGET':
      return handleChooseHandSwapTarget(state, action);
    case 'STORM_SELECT':
      return handleStormSelect(state, action);
    case 'ANSWER_RIDDLE':
      return handleAnswerRiddle(state, action, rng);
    case 'ANNOUNCE_SHESH':
      return handleAnnounceShesh(state, action);
    case 'CATCH_SHESH':
      return handleCatchShesh(state, action, rng);
    case 'TIMEOUT':
      return handleTimeout(state, action, rng);
  }
}

function handlePlayCard(
  state: GameState,
  action: Extract<GameAction, { type: 'PLAY_CARD' }>,
  rng: Rng,
  riddleProvider: NonNullable<ActionContext['riddleProvider']>,
): ActionResult {
  if (state.phase !== 'playing') {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const cur = currentPlayer(state);
  if (cur.id !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  const playerIndex = state.currentPlayerIndex;
  const player = state.players[playerIndex];
  if (!player) return { ok: false, error: 'UNKNOWN_PLAYER' };
  const card = player.hand.find((item) => item.id === action.cardId);
  if (!card) return { ok: false, error: 'CARD_NOT_IN_HAND' };
  const top = topDiscard(state);
  if (!isCardLegal(card, top, state.activeColor)) {
    return { ok: false, error: 'CARD_NOT_LEGAL' };
  }

  const newHand = player.hand.filter((item) => item.id !== action.cardId);
  let s: GameState = {
    ...state,
    players: state.players.map((item, index) =>
      index === playerIndex ? { ...item, hand: newHand } : item,
    ),
    discardPile: [...state.discardPile, card],
    drewThisTurn: false,
    turnCount: state.turnCount + 1,
  };

  if (card.kind === 'wild') {
    return {
      ok: true,
      state: {
        ...s,
        phase: 'awaiting_color',
        pending: {
          ...s.pending,
          color: {
            chooserId: action.playerId,
            sourceKind: card.action,
          },
        },
      },
    };
  }

  s = { ...s, activeColor: card.color };
  if (card.kind === 'number') {
    return { ok: true, state: finishPlay(s, playerIndex, 0, false) };
  }

  if (card.action === 'skip') {
    return { ok: true, state: finishPlay(s, playerIndex, 1, false) };
  }
  if (card.action === 'reverse') {
    if (state.players.length === 2) {
      return { ok: true, state: finishPlay(s, playerIndex, 1, false) };
    }
    return { ok: true, state: finishPlay(s, playerIndex, 0, true) };
  }

  const nextIndex = computeNextIndex(
    state.players.length,
    playerIndex,
    state.direction,
    0,
  );
  const nextPlayer = s.players[nextIndex];
  if (!nextPlayer) return { ok: true, state: s };
  const giveResult = giveCards(s, nextPlayer.id, 2, rng);
  return {
    ok: true,
    state: finishPlay(giveResult.state, playerIndex, 1, false),
  };
}

function handleDrawCard(
  state: GameState,
  action: Extract<GameAction, { type: 'DRAW_CARD' }>,
  rng: Rng,
): ActionResult {
  if (state.phase !== 'playing') {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const cur = currentPlayer(state);
  if (cur.id !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  const top = topDiscard(state);
  if (hasAnyLegalMove(cur.hand, top, state.activeColor)) {
    return { ok: false, error: 'CANNOT_DRAW_WHEN_LEGAL_MOVE_EXISTS' };
  }
  const result = drawOne(state, rng);
  if (!result.card) {
    return { ok: false, error: 'NO_DRAW_AVAILABLE' };
  }
  const s: GameState = {
    ...result.state,
    players: result.state.players.map((player, index) =>
      index === state.currentPlayerIndex
        ? { ...player, hand: [...player.hand, result.card!] }
        : player,
    ),
  };
  if (isCardLegal(result.card, top, state.activeColor)) {
    return { ok: true, state: { ...s, drewThisTurn: true } };
  }
  const nextIndex = computeNextIndex(
    state.players.length,
    state.currentPlayerIndex,
    state.direction,
    0,
  );
  return {
    ok: true,
    state: {
      ...s,
      currentPlayerIndex: nextIndex,
      drewThisTurn: false,
      turnCount: state.turnCount + 1,
    },
  };
}

function handlePassTurn(
  state: GameState,
  action: Extract<GameAction, { type: 'PASS_TURN' }>,
): ActionResult {
  if (state.phase !== 'playing') {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const cur = currentPlayer(state);
  if (cur.id !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  if (!state.drewThisTurn) {
    return { ok: false, error: 'NOT_APPLICABLE' };
  }
  const nextIndex = computeNextIndex(
    state.players.length,
    state.currentPlayerIndex,
    state.direction,
    0,
  );
  return {
    ok: true,
    state: {
      ...state,
      currentPlayerIndex: nextIndex,
      drewThisTurn: false,
      turnCount: state.turnCount + 1,
    },
  };
}

function handleChooseColor(
  state: GameState,
  action: Extract<GameAction, { type: 'CHOOSE_COLOR' }>,
): ActionResult {
  if (state.phase !== 'awaiting_color' || !state.pending.color) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  if (state.pending.color.chooserId !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  if (!COLORS.includes(action.color)) {
    return { ok: false, error: 'INVALID_COLOR' };
  }

  const sourceKind: WildKind = state.pending.color.sourceKind;
  let s: GameState = {
    ...state,
    activeColor: action.color,
    pending: { ...state.pending, color: undefined },
  };

  if (sourceKind === 'handswap') {
    return {
      ok: true,
      state: {
        ...s,
        phase: 'awaiting_handswap_target',
        pending: {
          ...s.pending,
          handSwap: { chooserId: action.playerId, targetId: null },
        },
      },
    };
  }
  if (sourceKind === 'storm') {
    const canSelect = s.players
      .filter((player) => player.hand.length > 0)
      .map((player) => player.id);
    const storm: PendingStorm = {
      canSelect,
      selected: {},
      incomingFrom: {},
    };
    return {
      ok: true,
      state: {
        ...s,
        phase: 'awaiting_storm',
        pending: { ...s.pending, storm },
      },
    };
  }
  return { ok: true, state: s };
}

function handleChooseColorWithProvider(
  state: GameState,
  action: Extract<GameAction, { type: 'CHOOSE_COLOR' }>,
  riddleProvider: NonNullable<ActionContext['riddleProvider']>,
): ActionResult {
  const base = handleChooseColor(state, action);
  if (!base.ok) return base;
  if (state.pending.color?.sourceKind !== 'riddle') return base;

  const nextIndex = computeNextIndex(
    base.state.players.length,
    base.state.currentPlayerIndex,
    base.state.direction,
    0,
  );
  const nextPlayer = base.state.players[nextIndex];
  if (!nextPlayer) return { ok: false, error: 'UNKNOWN_PLAYER' };
  const question = riddleProvider.next();
  return {
    ok: true,
    state: {
      ...base.state,
      phase: 'awaiting_riddle_answer',
      pending: {
        ...base.state.pending,
        riddle: {
          answerPlayerId: nextPlayer.id,
          questionId: question.id,
          correctIndex: question.correctIndex,
          answered: false,
          answerWasCorrect: null,
        },
      },
    },
  };
}

function handleChooseHandSwapTarget(
  state: GameState,
  action: Extract<GameAction, { type: 'CHOOSE_HANDSWAP_TARGET' }>,
): ActionResult {
  if (
    state.phase !== 'awaiting_handswap_target' ||
    !state.pending.handSwap
  ) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  if (state.pending.handSwap.chooserId !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  if (action.targetId === action.playerId) {
    return { ok: false, error: 'SELF_TARGET' };
  }
  const targetIndex = getPlayerIndex(state, action.targetId);
  if (targetIndex === -1) {
    return { ok: false, error: 'INVALID_TARGET' };
  }
  const chooserIndex = state.currentPlayerIndex;
  const chooser = state.players[chooserIndex];
  const target = state.players[targetIndex];
  if (!chooser || !target) return { ok: false, error: 'INVALID_TARGET' };
  const swappedPlayers = state.players.map((player, index) => {
    if (index === chooserIndex) return { ...player, hand: target.hand };
    if (index === targetIndex) return { ...player, hand: chooser.hand };
    return player;
  });
  const s: GameState = {
    ...state,
    players: swappedPlayers,
    pending: { ...state.pending, handSwap: undefined },
  };
  return { ok: true, state: finishPlay(s, chooserIndex, 0, false) };
}

function handleStormSelect(
  state: GameState,
  action: Extract<GameAction, { type: 'STORM_SELECT' }>,
): ActionResult {
  if (state.phase !== 'awaiting_storm' || !state.pending.storm) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const storm = state.pending.storm;
  if (!storm.canSelect.includes(action.playerId)) {
    return { ok: false, error: 'NOT_STORM_PLAYER' };
  }
  if (storm.selected[action.playerId] !== undefined) {
    return { ok: false, error: 'ALREADY_SUBMITTED' };
  }
  const player = getPlayer(state, action.playerId);
  if (!player) return { ok: false, error: 'UNKNOWN_PLAYER' };
  const card = player.hand.find((item) => item.id === action.cardId);
  if (!card) return { ok: false, error: 'CARD_NOT_IN_HAND' };

  const selected = { ...storm.selected, [action.playerId]: action.cardId };
  if (!storm.canSelect.every((id) => selected[id] !== undefined)) {
    return {
      ok: true,
      state: {
        ...state,
        pending: { ...state.pending, storm: { ...storm, selected } },
      },
    };
  }

  const selectedCards: Record<string, Card> = {};
  for (const [playerId, cardId] of Object.entries(selected)) {
    const submitter = getPlayer(state, playerId);
    const submittedCard = submitter?.hand.find(
      (item) => item.id === cardId,
    );
    if (submittedCard) selectedCards[playerId] = submittedCard;
  }
  const newHands: Record<string, Card[]> = {};
  for (const player of state.players) {
    const sentCardId = selected[player.id];
    newHands[player.id] = sentCardId
      ? player.hand.filter((card) => card.id !== sentCardId)
      : [...player.hand];
  }
  for (const [senderId, card] of Object.entries(selectedCards)) {
    const senderIndex = getPlayerIndex(state, senderId);
    if (senderIndex === -1) continue;
    const receiverIndex = computeNextIndex(
      state.players.length,
      senderIndex,
      state.direction,
      0,
    );
    const receiver = state.players[receiverIndex];
    if (receiver) newHands[receiver.id]!.push(card);
  }
  const updatedPlayers = state.players.map((player) => ({
    ...player,
    hand: newHands[player.id]!,
  }));
  let s: GameState = {
    ...state,
    players: updatedPlayers,
    pending: { ...state.pending, storm: undefined },
  };

  const winners = s.players.filter((player) => player.hand.length === 0);
  if (winners.length > 0) {
    const currentId = s.players[state.currentPlayerIndex]?.id;
    const winner =
      winners.find((player) => player.id === currentId) ?? winners[0];
    if (winner) {
      return {
        ok: true,
        state: { ...s, phase: 'ended', winnerId: winner.id },
      };
    }
  }
  return {
    ok: true,
    state: finishPlay(s, state.currentPlayerIndex, 0, false),
  };
}

function handleAnswerRiddle(
  state: GameState,
  action: Extract<GameAction, { type: 'ANSWER_RIDDLE' }>,
  rng: Rng,
): ActionResult {
  if (state.phase !== 'awaiting_riddle_answer' || !state.pending.riddle) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const riddle = state.pending.riddle;
  if (riddle.answerPlayerId !== action.playerId) {
    return { ok: false, error: 'NOT_RIDDLE_PLAYER' };
  }
  if (riddle.answered) {
    return { ok: false, error: 'ALREADY_SUBMITTED' };
  }
  if (
    !Number.isInteger(action.optionIndex) ||
    action.optionIndex < 0 ||
    action.optionIndex > 9
  ) {
    return { ok: false, error: 'INVALID_ANSWER' };
  }
  const correct = action.optionIndex === riddle.correctIndex;
  let s: GameState = {
    ...state,
    pending: {
      ...state.pending,
      riddle: {
        ...riddle,
        answered: true,
        answerWasCorrect: correct,
      },
    },
  };
  if (!correct) {
    const giveResult = giveCards(
      s,
      action.playerId,
      s.settings.failurePenalty,
      rng,
    );
    return {
      ok: true,
      state: finishPlay(
        giveResult.state,
        state.currentPlayerIndex,
        1,
        false,
      ),
    };
  }
  return {
    ok: true,
    state: finishPlay(s, state.currentPlayerIndex, 0, false),
  };
}

function handleAnnounceShesh(
  state: GameState,
  action: Extract<GameAction, { type: 'ANNOUNCE_SHESH' }>,
): ActionResult {
  if (state.phase !== 'shesh_window' || !state.pending.shesh) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  if (state.pending.shesh.playerId !== action.playerId) {
    return { ok: false, error: 'NOT_YOUR_TURN' };
  }
  if (state.pending.shesh.announced) {
    return { ok: false, error: 'ALREADY_SUBMITTED' };
  }
  if (state.pending.shesh.caught) {
    return { ok: false, error: 'NOT_APPLICABLE' };
  }
  return {
    ok: true,
    state: {
      ...state,
      phase: 'playing',
      pending: { ...state.pending, shesh: undefined },
    },
  };
}

function handleCatchShesh(
  state: GameState,
  action: Extract<GameAction, { type: 'CATCH_SHESH' }>,
  rng: Rng,
): ActionResult {
  if (state.phase !== 'shesh_window' || !state.pending.shesh) {
    return { ok: false, error: 'WRONG_PHASE' };
  }
  const shesh = state.pending.shesh;
  if (shesh.announced) return { ok: false, error: 'NOT_APPLICABLE' };
  if (shesh.caught) return { ok: false, error: 'NOT_APPLICABLE' };
  if (shesh.playerId === action.playerId) {
    return { ok: false, error: 'SELF_TARGET' };
  }
  if (shesh.playerId !== action.targetPlayerId) {
    return { ok: false, error: 'INVALID_TARGET' };
  }
  const giveResult = giveCards(
    state,
    shesh.playerId,
    state.settings.failurePenalty,
    rng,
  );
  return {
    ok: true,
    state: {
      ...giveResult.state,
      phase: 'playing',
      pending: { ...state.pending, shesh: undefined },
    },
  };
}

function handleTimeout(
  state: GameState,
  action: Extract<GameAction, { type: 'TIMEOUT' }>,
  rng: Rng,
): ActionResult {
  if (action.phase === 'shesh_window' && state.phase === 'shesh_window') {
    if (!state.pending.shesh) return { ok: false, error: 'WRONG_PHASE' };
    if (state.pending.shesh.playerId !== action.playerId) {
      return { ok: false, error: 'NOT_YOUR_TURN' };
    }
    return {
      ok: true,
      state: {
        ...state,
        phase: 'playing',
        pending: { ...state.pending, shesh: undefined },
      },
    };
  }
  if (
    action.phase === 'awaiting_riddle_answer' &&
    state.phase === 'awaiting_riddle_answer' &&
    state.pending.riddle &&
    !state.pending.riddle.answered
  ) {
    const riddle = state.pending.riddle;
    if (riddle.answerPlayerId !== action.playerId) {
      return { ok: false, error: 'NOT_RIDDLE_PLAYER' };
    }
    const giveResult = giveCards(
      state,
      riddle.answerPlayerId,
      state.settings.failurePenalty,
      rng,
    );
    const answerIndex = getPlayerIndex(giveResult.state, riddle.answerPlayerId);
    if (answerIndex === state.currentPlayerIndex) {
      return {
        ok: true,
        state: finishPlay(
          giveResult.state,
          state.currentPlayerIndex,
          1,
          false,
        ),
      };
    }
    return {
      ok: true,
      state: finishPlay(
        giveResult.state,
        state.currentPlayerIndex,
        1,
        false,
      ),
    };
  }
  return { ok: false, error: 'NOT_APPLICABLE' };
}
