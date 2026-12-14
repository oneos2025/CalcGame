export type DiscColor = 0 | 1 | 2; // 0 = empty, 1 = player (ivory), 2 = bot (amber)
export type BotDifficulty = 'casual' | 'tactician' | 'master';

export const ROWS = 6;
export const COLS = 7;

export interface Coord {
  r: number;
  c: number;
}

export interface FourLineState {
  board: DiscColor[][];
  currentTurn: 1 | 2;
  winner: 0 | 1 | 2;
  isDraw: boolean;
  winningCells: Coord[];
  moves: number;
  lastDrop: Coord | null;
  difficulty: BotDifficulty;
}

export function createFourLineState(difficulty: BotDifficulty = 'tactician'): FourLineState {
  return {
    board: Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => 0 as DiscColor)),
    currentTurn: 1,
    winner: 0,
    isDraw: false,
    winningCells: [],
    moves: 0,
    lastDrop: null,
    difficulty,
  };
}

export function getAvailableRow(board: DiscColor[][], col: number): number {
  if (col < 0 || col >= COLS) return -1;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

export function getValidColumns(board: DiscColor[][]): number[] {
  const valid: number[] = [];
  // Center-first ordering helps alpha-beta pruning & natural play
  const order = [3, 2, 4, 1, 5, 0, 6];
  for (const c of order) {
    if (board[0][c] === 0) valid.push(c);
  }
  return valid;
}

export function checkWinner(board: DiscColor[][]): { winner: 0 | 1 | 2; cells: Coord[] } {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const piece = board[r][c];
      if (piece === 0) continue;
      for (const [dr, dc] of dirs) {
        const cells: Coord[] = [{ r, c }];
        let k = 1;
        while (k < 4) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== piece) break;
          cells.push({ r: nr, c: nc });
          k++;
        }
        if (cells.length === 4) {
          return { winner: piece, cells };
        }
      }
    }
  }
  return { winner: 0, cells: [] };
}

export function dropDisc(state: FourLineState, col: number): FourLineState | null {
  if (state.winner !== 0 || state.isDraw) return null;
  const row = getAvailableRow(state.board, col);
  if (row === -1) return null;

  const nextBoard = state.board.map((r) => [...r]);
  nextBoard[row][col] = state.currentTurn;
  const { winner, cells } = checkWinner(nextBoard);
  const moves = state.moves + 1;
  const isDraw = winner === 0 && moves >= ROWS * COLS;

  return {
    ...state,
    board: nextBoard,
    currentTurn: state.currentTurn === 1 ? 2 : 1,
    winner,
    isDraw,
    winningCells: cells,
    moves,
    lastDrop: { r: row, c: col },
  };
}

function evaluateWindow(window: DiscColor[], botPiece: DiscColor): number {
  const oppPiece: DiscColor = botPiece === 2 ? 1 : 2;
  let botCount = 0;
  let oppCount = 0;
  let emptyCount = 0;
  for (const cell of window) {
    if (cell === botPiece) botCount++;
    else if (cell === oppPiece) oppCount++;
    else emptyCount++;
  }

  if (botCount === 4) return 10000;
  if (oppCount === 4) return -10000;
  let score = 0;
  if (botCount === 3 && emptyCount === 1) score += 18;
  else if (botCount === 2 && emptyCount === 2) score += 4;
  if (oppCount === 3 && emptyCount === 1) score -= 24;
  else if (oppCount === 2 && emptyCount === 2) score -= 3;
  return score;
}

function scoreBoard(board: DiscColor[][], botPiece: DiscColor): number {
  let score = 0;
  // Center column control bonus
  const centerCol = Math.floor(COLS / 2);
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === botPiece) centerCount++;
  }
  score += centerCount * 4;

  // Horizontal
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += evaluateWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]], botPiece);
    }
  }
  // Vertical
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += evaluateWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]], botPiece);
    }
  }
  // Diagonal down-right
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += evaluateWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]], botPiece);
    }
  }
  // Diagonal down-left
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 3; c < COLS; c++) {
      score += evaluateWindow([board[r][c], board[r + 1][c - 1], board[r + 2][c - 2], board[r + 3][c - 3]], botPiece);
    }
  }
  return score;
}

function minimax(
  board: DiscColor[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): { col: number; score: number } {
  const validCols = getValidColumns(board);
  const { winner } = checkWinner(board);

  if (winner === 2) return { col: -1, score: 100000 + depth * 50 };
  if (winner === 1) return { col: -1, score: -100000 - depth * 50 };
  if (validCols.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: scoreBoard(board, 2) };

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const row = getAvailableRow(board, col);
      board[row][col] = 2;
      const evalScore = minimax(board, depth - 1, alpha, beta, false).score;
      board[row][col] = 0;
      if (evalScore > bestScore) {
        bestScore = evalScore;
        bestCol = col;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  } else {
    let bestScore = Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const row = getAvailableRow(board, col);
      board[row][col] = 1;
      const evalScore = minimax(board, depth - 1, alpha, beta, true).score;
      board[row][col] = 0;
      if (evalScore < bestScore) {
        bestScore = evalScore;
        bestCol = col;
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  }
}

export function chooseBotColumn(state: FourLineState): number {
  const validCols = getValidColumns(state.board);
  if (validCols.length === 0) return -1;

  // Immediate win check
  for (const col of validCols) {
    const row = getAvailableRow(state.board, col);
    state.board[row][col] = 2;
    const isWin = checkWinner(state.board).winner === 2;
    state.board[row][col] = 0;
    if (isWin) return col;
  }

  // Immediate block check
  for (const col of validCols) {
    const row = getAvailableRow(state.board, col);
    state.board[row][col] = 1;
    const isOppWin = checkWinner(state.board).winner === 1;
    state.board[row][col] = 0;
    if (isOppWin) return col;
  }

  if (state.difficulty === 'casual' && Math.random() < 0.35) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const depth = state.difficulty === 'casual' ? 2 : state.difficulty === 'tactician' ? 4 : 5;
  const boardCopy = state.board.map((r) => [...r]);
  return minimax(boardCopy, depth, -Infinity, Infinity, true).col;
}

export function calculateFourLineScore(won: boolean, moves: number, difficulty: BotDifficulty): number {
  if (!won) return Math.max(40, moves * 10);
  const diffMult = difficulty === 'master' ? 2 : difficulty === 'tactician' ? 1.5 : 1;
  const speedBonus = Math.max(100, (42 - moves) * 35);
  return Math.round((500 + speedBonus) * diffMult);
}
