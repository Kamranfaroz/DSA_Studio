export const BOARD_SIZE = 4;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

// Symmetric node weights (total = 32): center = 3, edges = 2, corners = 1.
export const CELL_WEIGHTS: readonly number[] = [1, 2, 2, 1, 2, 3, 3, 2, 2, 3, 3, 2, 1, 2, 2, 1];

export type PlayerMark = "player" | "computer";
export type DifficultyId = "casual" | "tactical";
export type OpponentMode = "computer" | "local";
export type GameStatus = "playing" | "player-win" | "computer-win" | "tie";
export type WinReason = "line" | "tie" | null;

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  casual: {
    id: "casual",
    label: "Casual",
    description:
      "Takes open 3-in-a-row wins and favors high-value nodes without looking ahead for blocks.",
  },
  tactical: {
    id: "tactical",
    label: "Tactical",
    description: "Searches ahead locally to block threats, create forks, and claim stronger nodes.",
  },
};

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ["casual", "tactical"];

export interface SignalGridState {
  board: readonly (PlayerMark | null)[];
  turn: PlayerMark;
  status: GameStatus;
  winReason: WinReason;
  winningLine: readonly number[] | null;
  scores: { player: number; computer: number };
  lastMove: number | null;
  moveCount: number;
}

export type MoveResult =
  | { ok: true; state: SignalGridState }
  | { ok: false; reason: "game-over" | "out-of-bounds" | "occupied"; state: SignalGridState };

// All 24 length-3 lines on a 4x4 grid (horizontal, vertical, and diagonal).
export const WIN_LINES: readonly (readonly [number, number, number])[] = (() => {
  const lines: [number, number, number][] = [];
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      for (const [dr, dc] of dirs) {
        const r2 = r + dr * 2;
        const c2 = c + dc * 2;
        if (r2 >= 0 && r2 < BOARD_SIZE && c2 >= 0 && c2 < BOARD_SIZE) {
          lines.push([r * BOARD_SIZE + c, (r + dr) * BOARD_SIZE + (c + dc), r2 * BOARD_SIZE + c2]);
        }
      }
    }
  }
  return lines;
})();

export function otherPlayer(mark: PlayerMark): PlayerMark {
  return mark === "player" ? "computer" : "player";
}

export function findWinningLine(
  board: readonly (PlayerMark | null)[],
  mark: PlayerMark,
): readonly number[] | null {
  for (const line of WIN_LINES) {
    if (board[line[0]] === mark && board[line[1]] === mark && board[line[2]] === mark) {
      return line;
    }
  }
  return null;
}

export function computeScores(board: readonly (PlayerMark | null)[]): {
  player: number;
  computer: number;
} {
  let player = 0;
  let computer = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === "player") player += CELL_WEIGHTS[i];
    else if (board[i] === "computer") computer += CELL_WEIGHTS[i];
  }
  return { player, computer };
}

export function createInitialState(startingTurn: PlayerMark = "player"): SignalGridState {
  return {
    board: Array<PlayerMark | null>(CELL_COUNT).fill(null),
    turn: startingTurn,
    status: "playing",
    winReason: null,
    winningLine: null,
    scores: { player: 0, computer: 0 },
    lastMove: null,
    moveCount: 0,
  };
}

export function createStateFromBoard(
  board: readonly (PlayerMark | null)[],
  turn: PlayerMark = "player",
): SignalGridState {
  if (board.length !== CELL_COUNT) {
    throw new Error(`Expected ${CELL_COUNT} cells, received ${board.length}`);
  }
  const copy = board.slice();
  const scores = computeScores(copy);
  const moveCount = copy.filter((cell) => cell !== null).length;

  const playerLine = findWinningLine(copy, "player");
  if (playerLine) {
    return {
      board: copy,
      turn,
      status: "player-win",
      winReason: "line",
      winningLine: playerLine,
      scores,
      lastMove: null,
      moveCount,
    };
  }
  const computerLine = findWinningLine(copy, "computer");
  if (computerLine) {
    return {
      board: copy,
      turn,
      status: "computer-win",
      winReason: "line",
      winningLine: computerLine,
      scores,
      lastMove: null,
      moveCount,
    };
  }
  if (moveCount === CELL_COUNT) {
    return {
      board: copy,
      turn,
      status: "tie",
      winReason: "tie",
      winningLine: null,
      scores,
      lastMove: null,
      moveCount,
    };
  }
  return {
    board: copy,
    turn,
    status: "playing",
    winReason: null,
    winningLine: null,
    scores,
    lastMove: null,
    moveCount,
  };
}

export function getLegalMoves(state: SignalGridState): number[] {
  if (state.status !== "playing") return [];
  const moves: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (state.board[i] === null) moves.push(i);
  }
  return moves;
}

export function isLegalMove(state: SignalGridState, index: number): boolean {
  return (
    state.status === "playing" &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < CELL_COUNT &&
    state.board[index] === null
  );
}

export function applyMove(state: SignalGridState, index: number): MoveResult {
  if (state.status !== "playing") {
    return { ok: false, reason: "game-over", state };
  }
  if (!Number.isInteger(index) || index < 0 || index >= CELL_COUNT) {
    return { ok: false, reason: "out-of-bounds", state };
  }
  if (state.board[index] !== null) {
    return { ok: false, reason: "occupied", state };
  }

  const mover = state.turn;
  const board = state.board.slice();
  board[index] = mover;
  const moveCount = state.moveCount + 1;
  const scores = {
    player: state.scores.player + (mover === "player" ? CELL_WEIGHTS[index] : 0),
    computer: state.scores.computer + (mover === "computer" ? CELL_WEIGHTS[index] : 0),
  };

  const line = findWinningLine(board, mover);
  if (line) {
    return {
      ok: true,
      state: {
        board,
        turn: mover,
        status: mover === "player" ? "player-win" : "computer-win",
        winReason: "line",
        winningLine: line,
        scores,
        lastMove: index,
        moveCount,
      },
    };
  }

  if (moveCount === CELL_COUNT) {
    return {
      ok: true,
      state: {
        board,
        turn: mover,
        status: "tie",
        winReason: "tie",
        winningLine: null,
        scores,
        lastMove: index,
        moveCount,
      },
    };
  }

  return {
    ok: true,
    state: {
      board,
      turn: otherPlayer(mover),
      status: "playing",
      winReason: null,
      winningLine: null,
      scores,
      lastMove: index,
      moveCount,
    },
  };
}

function findImmediateWinningMove(
  board: readonly (PlayerMark | null)[],
  mark: PlayerMark,
): number | null {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] !== null) continue;
    const next = board.slice();
    next[i] = mark;
    if (findWinningLine(next, mark)) return i;
  }
  return null;
}

function evaluateBoard(board: readonly (PlayerMark | null)[], perspective: PlayerMark): number {
  const rival = otherPlayer(perspective);
  let score = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === perspective) score += CELL_WEIGHTS[i] * 6;
    else if (board[i] === rival) score -= CELL_WEIGHTS[i] * 6;
  }
  for (const [a, b, c] of WIN_LINES) {
    let mine = 0;
    let theirs = 0;
    for (const idx of [a, b, c]) {
      if (board[idx] === perspective) mine++;
      else if (board[idx] === rival) theirs++;
    }
    if (mine > 0 && theirs === 0) {
      score += mine === 2 ? 40 : 4;
    } else if (theirs > 0 && mine === 0) {
      score -= theirs === 2 ? 44 : 4;
    }
  }
  return score;
}

function orderedMoves(board: readonly (PlayerMark | null)[]): number[] {
  const moves: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] === null) moves.push(i);
  }
  moves.sort((a, b) => CELL_WEIGHTS[b] - CELL_WEIGHTS[a] || a - b);
  return moves;
}

function negamax(
  board: (PlayerMark | null)[],
  turn: PlayerMark,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  filled: number,
): number {
  const moves = orderedMoves(board);
  if (moves.length === 0) return 0;
  if (depth === 0) {
    return evaluateBoard(board, turn);
  }

  let best = -Infinity;
  const nextTurn = otherPlayer(turn);

  for (const move of moves) {
    board[move] = turn;
    let value: number;
    if (findWinningLine(board, turn)) {
      value = 1000 - ply;
    } else if (filled + 1 === CELL_COUNT) {
      value = 0;
    } else {
      value = -negamax(board, nextTurn, depth - 1, ply + 1, -beta, -alpha, filled + 1);
    }
    board[move] = null;

    if (value > best) best = value;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }

  return best;
}

const TACTICAL_SEARCH_DEPTH = 4;

/**
 * Deterministically selects a legal move for `state.turn` using the chosen difficulty.
 * Always obeys the same legal-move rules as human players.
 */
export function chooseComputerMove(
  state: SignalGridState,
  difficulty: DifficultyId,
): number | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;

  const mover = state.turn;
  const immediateWin = findImmediateWinningMove(state.board, mover);
  if (immediateWin !== null) return immediateWin;

  if (difficulty === "casual") {
    let bestMove = legal[0];
    for (const move of legal) {
      if (CELL_WEIGHTS[move] > CELL_WEIGHTS[bestMove]) {
        bestMove = move;
      }
    }
    return bestMove;
  }

  // Tactical: always block an opponent's immediate 3-in-a-row win first.
  const opponentWin = findImmediateWinningMove(state.board, otherPlayer(mover));
  if (opponentWin !== null) return opponentWin;

  const board = state.board.slice();
  const candidates = orderedMoves(board);
  const nextTurn = otherPlayer(mover);
  let bestMove = candidates[0];
  let bestScore = -Infinity;

  for (const move of candidates) {
    board[move] = mover;
    let value: number;
    if (state.moveCount + 1 === CELL_COUNT) {
      value = 0;
    } else {
      value = -negamax(
        board,
        nextTurn,
        TACTICAL_SEARCH_DEPTH - 1,
        1,
        -Infinity,
        Infinity,
        state.moveCount + 1,
      );
    }
    board[move] = null;

    if (value > bestScore || (value === bestScore && move < bestMove)) {
      bestScore = value;
      bestMove = move;
    }
  }

  return bestMove;
}
