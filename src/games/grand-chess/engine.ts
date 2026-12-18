export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromoPiece = 'q' | 'r' | 'b' | 'n';

export interface ChessPiece {
  type: PieceType;
  color: PieceColor;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessMove {
  from: number;
  to: number;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  promotion?: PromoPiece;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q';
  uci: string;
  san: string;
}

export interface ChessState {
  board: (ChessPiece | null)[];
  turn: PieceColor;
  castling: CastlingRights;
  enPassant: number | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  fen: string;
  positionCounts: Record<string, number>;
  inCheck: boolean;
  status: 'active' | 'finished';
  result: 'ongoing' | 'white_win' | 'black_win' | 'draw';
  resultReason: string;
  lastMove: { from: number; to: number; san: string; uci: string } | null;
}

export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export function sqRank(sq: number): number {
  return sq >> 3;
}

export function sqFile(sq: number): number {
  return sq & 7;
}

export function makeSq(rank: number, file: number): number {
  return rank * 8 + file;
}

export function squareName(sq: number): string {
  return `${FILES[sqFile(sq)]}${8 - sqRank(sq)}`;
}

export function parseSquareName(name: string): number | null {
  if (!name || name.length < 2) return null;
  const f = FILES.indexOf(name[0].toLowerCase() as (typeof FILES)[number]);
  const rNum = Number(name[1]);
  if (f < 0 || !Number.isInteger(rNum) || rNum < 1 || rNum > 8) return null;
  return makeSq(8 - rNum, f);
}

export function oppositeColor(color: PieceColor): PieceColor {
  return color === 'w' ? 'b' : 'w';
}

function positionKeyFromParts(
  board: (ChessPiece | null)[],
  turn: PieceColor,
  castling: CastlingRights,
  enPassant: number | null
): string {
  let rows = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = board[makeSq(r, f)];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          rows += String(empty);
          empty = 0;
        }
        rows += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) rows += String(empty);
    if (r < 7) rows += '/';
  }
  const cStr =
    (castling.wK ? 'K' : '') +
      (castling.wQ ? 'Q' : '') +
      (castling.bK ? 'k' : '') +
      (castling.bQ ? 'q' : '') || '-';
  const epStr = enPassant !== null ? squareName(enPassant) : '-';
  return `${rows} ${turn} ${cStr} ${epStr}`;
}

export function serializeFen(state: {
  board: (ChessPiece | null)[];
  turn: PieceColor;
  castling: CastlingRights;
  enPassant: number | null;
  halfMoveClock: number;
  fullMoveNumber: number;
}): string {
  const key = positionKeyFromParts(state.board, state.turn, state.castling, state.enPassant);
  return `${key} ${state.halfMoveClock} ${state.fullMoveNumber}`;
}

export function parseFen(fen: string = STARTING_FEN): ChessState {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] || STARTING_FEN.split(' ')[0];
  const turn: PieceColor = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] || '-';
  const epToken = parts[3] || '-';
  const halfMoveClock = Math.max(0, Number.parseInt(parts[4] || '0', 10) || 0);
  const fullMoveNumber = Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1);

  const board: (ChessPiece | null)[] = new Array(64).fill(null);
  const rankStrings = placement.split('/');
  for (let r = 0; r < 8 && r < rankStrings.length; r++) {
    let f = 0;
    for (const ch of rankStrings[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
      } else {
        const lower = ch.toLowerCase() as PieceType;
        if (['p', 'n', 'b', 'r', 'q', 'k'].includes(lower) && f < 8) {
          board[makeSq(r, f)] = {
            type: lower,
            color: ch === ch.toUpperCase() ? 'w' : 'b',
          };
          f++;
        }
      }
    }
  }

  const castling: CastlingRights = {
    wK: castleStr.includes('K'),
    wQ: castleStr.includes('Q'),
    bK: castleStr.includes('k'),
    bQ: castleStr.includes('q'),
  };
  const enPassant = epToken !== '-' ? parseSquareName(epToken) : null;
  const key = positionKeyFromParts(board, turn, castling, enPassant);

  const state: ChessState = {
    board,
    turn,
    castling,
    enPassant,
    halfMoveClock,
    fullMoveNumber,
    fen: `${key} ${halfMoveClock} ${fullMoveNumber}`,
    positionCounts: { [key]: 1 },
    inCheck: isColorInCheck(board, turn),
    status: 'active',
    result: 'ongoing',
    resultReason: '',
    lastMove: null,
  };

  evaluateTerminalStatus(state);
  return state;
}

export function createInitialChessState(): ChessState {
  return parseFen(STARTING_FEN);
}

export function findKingSquare(board: (ChessPiece | null)[], color: PieceColor): number {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

const KNIGHT_OFFSETS: [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_OFFSETS: [number, number][] = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];
const BISHOP_DIRS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function isSquareAttacked(
  board: (ChessPiece | null)[],
  sq: number,
  byColor: PieceColor
): boolean {
  const r = sqRank(sq);
  const f = sqFile(sq);

  // Pawn attacks: a pawn of `byColor` attacks toward `sq`
  const pawnDir = byColor === 'w' ? 1 : -1; // rank index where attacker pawn sits relative to target
  const pr = r + pawnDir;
  if (pr >= 0 && pr < 8) {
    for (const df of [-1, 1]) {
      const pf = f + df;
      if (pf >= 0 && pf < 8) {
        const p = board[makeSq(pr, pf)];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }

  // Knights
  for (const [dr, df] of KNIGHT_OFFSETS) {
    const nr = r + dr;
    const nf = f + df;
    if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
      const p = board[makeSq(nr, nf)];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King
  for (const [dr, df] of KING_OFFSETS) {
    const kr = r + dr;
    const kf = f + df;
    if (kr >= 0 && kr < 8 && kf >= 0 && kf < 8) {
      const p = board[makeSq(kr, kf)];
      if (p && p.color === byColor && p.type === 'k') return true;
    }
  }

  // Bishops / Queens
  for (const [dr, df] of BISHOP_DIRS) {
    let cr = r + dr;
    let cf = f + df;
    while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
      const p = board[makeSq(cr, cf)];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      cr += dr;
      cf += df;
    }
  }

  // Rooks / Queens
  for (const [dr, df] of ROOK_DIRS) {
    let cr = r + dr;
    let cf = f + df;
    while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
      const p = board[makeSq(cr, cf)];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      cr += dr;
      cf += df;
    }
  }

  return false;
}

export function isColorInCheck(board: (ChessPiece | null)[], color: PieceColor): boolean {
  const kSq = findKingSquare(board, color);
  if (kSq === -1) return false;
  return isSquareAttacked(board, kSq, oppositeColor(color));
}

interface RawMove {
  from: number;
  to: number;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  promotion?: PromoPiece;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q';
}

function generatePseudoMovesForSquare(state: ChessState, from: number): RawMove[] {
  const piece = state.board[from];
  if (!piece || piece.color !== state.turn) return [];

  const moves: RawMove[] = [];
  const r = sqRank(from);
  const f = sqFile(from);
  const opp = oppositeColor(piece.color);

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRank = piece.color === 'w' ? 6 : 1;
    const promoRank = piece.color === 'w' ? 0 : 7;

    const pushPawnMove = (to: number, captured?: PieceType, isEnPassant = false) => {
      if (sqRank(to) === promoRank) {
        (['q', 'r', 'b', 'n'] as PromoPiece[]).forEach((promo) => {
          moves.push({ from, to, piece: 'p', color: piece.color, captured, promotion: promo });
        });
      } else {
        moves.push({ from, to, piece: 'p', color: piece.color, captured, isEnPassant });
      }
    };

    const oneStepR = r + dir;
    if (oneStepR >= 0 && oneStepR < 8) {
      const oneSq = makeSq(oneStepR, f);
      if (!state.board[oneSq]) {
        pushPawnMove(oneSq);
        const twoStepR = r + dir * 2;
        if (r === startRank && twoStepR >= 0 && twoStepR < 8) {
          const twoSq = makeSq(twoStepR, f);
          if (!state.board[twoSq]) {
            moves.push({ from, to: twoSq, piece: 'p', color: piece.color });
          }
        }
      }
      for (const df of [-1, 1]) {
        const cf = f + df;
        if (cf >= 0 && cf < 8) {
          const capSq = makeSq(oneStepR, cf);
          const target = state.board[capSq];
          if (target && target.color === opp) {
            pushPawnMove(capSq, target.type);
          } else if (state.enPassant === capSq) {
            pushPawnMove(capSq, 'p', true);
          }
        }
      }
    }
    return moves;
  }

  if (piece.type === 'n') {
    for (const [dr, df] of KNIGHT_OFFSETS) {
      const nr = r + dr;
      const nf = f + df;
      if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
        const to = makeSq(nr, nf);
        const target = state.board[to];
        if (!target || target.color === opp) {
          moves.push({ from, to, piece: 'n', color: piece.color, captured: target?.type });
        }
      }
    }
    return moves;
  }

  if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs =
      piece.type === 'b'
        ? BISHOP_DIRS
        : piece.type === 'r'
        ? ROOK_DIRS
        : [...BISHOP_DIRS, ...ROOK_DIRS];
    for (const [dr, df] of dirs) {
      let cr = r + dr;
      let cf = f + df;
      while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
        const to = makeSq(cr, cf);
        const target = state.board[to];
        if (!target) {
          moves.push({ from, to, piece: piece.type, color: piece.color });
        } else {
          if (target.color === opp) {
            moves.push({ from, to, piece: piece.type, color: piece.color, captured: target.type });
          }
          break;
        }
        cr += dr;
        cf += df;
      }
    }
    return moves;
  }

  // King + Castling
  for (const [dr, df] of KING_OFFSETS) {
    const kr = r + dr;
    const kf = f + df;
    if (kr >= 0 && kr < 8 && kf >= 0 && kf < 8) {
      const to = makeSq(kr, kf);
      const target = state.board[to];
      if (!target || target.color === opp) {
        moves.push({ from, to, piece: 'k', color: piece.color, captured: target?.type });
      }
    }
  }

  const homeRank = piece.color === 'w' ? 7 : 0;
  if (r === homeRank && f === 4 && !isSquareAttacked(state.board, from, opp)) {
    const canKingSide = piece.color === 'w' ? state.castling.wK : state.castling.bK;
    const canQueenSide = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;

    if (
      canKingSide &&
      !state.board[makeSq(homeRank, 5)] &&
      !state.board[makeSq(homeRank, 6)] &&
      state.board[makeSq(homeRank, 7)]?.type === 'r' &&
      state.board[makeSq(homeRank, 7)]?.color === piece.color &&
      !isSquareAttacked(state.board, makeSq(homeRank, 5), opp) &&
      !isSquareAttacked(state.board, makeSq(homeRank, 6), opp)
    ) {
      moves.push({
        from,
        to: makeSq(homeRank, 6),
        piece: 'k',
        color: piece.color,
        isCastle: 'K',
      });
    }

    if (
      canQueenSide &&
      !state.board[makeSq(homeRank, 3)] &&
      !state.board[makeSq(homeRank, 2)] &&
      !state.board[makeSq(homeRank, 1)] &&
      state.board[makeSq(homeRank, 0)]?.type === 'r' &&
      state.board[makeSq(homeRank, 0)]?.color === piece.color &&
      !isSquareAttacked(state.board, makeSq(homeRank, 3), opp) &&
      !isSquareAttacked(state.board, makeSq(homeRank, 2), opp)
    ) {
      moves.push({
        from,
        to: makeSq(homeRank, 2),
        piece: 'k',
        color: piece.color,
        isCastle: 'Q',
      });
    }
  }

  return moves;
}

function executeRawOnBoard(board: (ChessPiece | null)[], m: RawMove): (ChessPiece | null)[] {
  const next = board.slice();
  next[m.from] = null;
  next[m.to] = { type: m.promotion ?? m.piece, color: m.color };

  if (m.isEnPassant) {
    const capSq = makeSq(sqRank(m.from), sqFile(m.to));
    next[capSq] = null;
  } else if (m.isCastle === 'K') {
    const hr = sqRank(m.from);
    next[makeSq(hr, 5)] = next[makeSq(hr, 7)];
    next[makeSq(hr, 7)] = null;
  } else if (m.isCastle === 'Q') {
    const hr = sqRank(m.from);
    next[makeSq(hr, 3)] = next[makeSq(hr, 0)];
    next[makeSq(hr, 0)] = null;
  }
  return next;
}

function getAllLegalRawMoves(state: ChessState): RawMove[] {
  if (state.status === 'finished') return [];
  const legal: RawMove[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p || p.color !== state.turn) continue;
    const pseudo = generatePseudoMovesForSquare(state, sq);
    for (const m of pseudo) {
      const nextBoard = executeRawOnBoard(state.board, m);
      if (!isColorInCheck(nextBoard, state.turn)) {
        legal.push(m);
      }
    }
  }
  return legal;
}

function buildSan(
  m: RawMove,
  allLegal: RawMove[],
  givesCheck: boolean,
  isMate: boolean
): string {
  const suffix = isMate ? '#' : givesCheck ? '+' : '';
  if (m.isCastle === 'K') return `O-O${suffix}`;
  if (m.isCastle === 'Q') return `O-O-O${suffix}`;

  const dest = squareName(m.to);
  if (m.piece === 'p') {
    const capPrefix = m.captured ? `${FILES[sqFile(m.from)]}x` : '';
    const promoSuffix = m.promotion ? `=${m.promotion.toUpperCase()}` : '';
    return `${capPrefix}${dest}${promoSuffix}${suffix}`;
  }

  const pieceChar = m.piece.toUpperCase();
  const peers = allLegal.filter(
    (o) => o.piece === m.piece && o.to === m.to && o.from !== m.from
  );
  let disambig = '';
  if (peers.length > 0) {
    const sameFile = peers.some((o) => sqFile(o.from) === sqFile(m.from));
    const sameRank = peers.some((o) => sqRank(o.from) === sqRank(m.from));
    if (!sameFile) disambig = FILES[sqFile(m.from)];
    else if (!sameRank) disambig = String(8 - sqRank(m.from));
    else disambig = squareName(m.from);
  }
  const cap = m.captured ? 'x' : '';
  return `${pieceChar}${disambig}${cap}${dest}${suffix}`;
}

export function getAllLegalMoves(state: ChessState): ChessMove[] {
  const legalRaw = getAllLegalRawMoves(state);
  return legalRaw.map((m) => ({
    ...m,
    uci: `${squareName(m.from)}${squareName(m.to)}${m.promotion ?? ''}`,
    san: `${squareName(m.from)}${squareName(m.to)}`,
  }));
}

export function getLegalMovesFrom(state: ChessState, fromSq: number): ChessMove[] {
  if (state.status === 'finished') return [];
  const p = state.board[fromSq];
  if (!p || p.color !== state.turn) return [];
  return generatePseudoMovesForSquare(state, fromSq)
    .filter((m) => !isColorInCheck(executeRawOnBoard(state.board, m), state.turn))
    .map((m) => ({
      ...m,
      uci: `${squareName(m.from)}${squareName(m.to)}${m.promotion ?? ''}`,
      san: `${squareName(m.from)}${squareName(m.to)}`,
    }));
}

function hasInsufficientMaterial(board: (ChessPiece | null)[]): boolean {
  const minorOrMajor: { type: PieceType; color: PieceColor; sq: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || p.type === 'k') continue;
    if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
    minorOrMajor.push({ type: p.type, color: p.color, sq });
  }
  if (minorOrMajor.length <= 1) return true; // K vs K, K+B vs K, K+N vs K
  if (minorOrMajor.length === 2) {
    const [a, b] = minorOrMajor;
    if (a.type === 'b' && b.type === 'b') {
      const colorA = (sqRank(a.sq) + sqFile(a.sq)) % 2;
      const colorB = (sqRank(b.sq) + sqFile(b.sq)) % 2;
      return colorA === colorB;
    }
  }
  return false;
}

function evaluateTerminalStatus(state: ChessState): void {
  const legal = getAllLegalRawMoves(state);
  if (legal.length === 0) {
    state.status = 'finished';
    if (state.inCheck) {
      state.result = state.turn === 'w' ? 'black_win' : 'white_win';
      state.resultReason = 'Checkmate';
    } else {
      state.result = 'draw';
      state.resultReason = 'Stalemate';
    }
    return;
  }

  if (state.halfMoveClock >= 100) {
    state.status = 'finished';
    state.result = 'draw';
    state.resultReason = 'Fifty-move rule';
    return;
  }

  if (hasInsufficientMaterial(state.board)) {
    state.status = 'finished';
    state.result = 'draw';
    state.resultReason = 'Insufficient material';
    return;
  }

  const key = positionKeyFromParts(state.board, state.turn, state.castling, state.enPassant);
  if ((state.positionCounts[key] ?? 0) >= 3) {
    state.status = 'finished';
    state.result = 'draw';
    state.resultReason = 'Threefold repetition';
  }
}

export function applyChessMove(
  state: ChessState,
  fromSq: number,
  toSq: number,
  promotion?: PromoPiece
): { next: ChessState; move: ChessMove } | null {
  if (state.status === 'finished') return null;

  const allLegal = getAllLegalRawMoves(state);
  const chosen = allLegal.find(
    (m) =>
      m.from === fromSq &&
      m.to === toSq &&
      (!m.promotion || m.promotion === (promotion ?? 'q'))
  );
  if (!chosen) return null;

  const nextBoard = executeRawOnBoard(state.board, chosen);
  const nextTurn = oppositeColor(state.turn);
  const nextCastling: CastlingRights = { ...state.castling };

  if (chosen.piece === 'k') {
    if (chosen.color === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (chosen.from === 63 || chosen.to === 63) nextCastling.wK = false;
  if (chosen.from === 56 || chosen.to === 56) nextCastling.wQ = false;
  if (chosen.from === 7 || chosen.to === 7) nextCastling.bK = false;
  if (chosen.from === 0 || chosen.to === 0) nextCastling.bQ = false;

  let nextEp: number | null = null;
  if (chosen.piece === 'p' && Math.abs(sqRank(chosen.to) - sqRank(chosen.from)) === 2) {
    nextEp = makeSq((sqRank(chosen.from) + sqRank(chosen.to)) / 2, sqFile(chosen.from));
  }

  const nextHalfMove =
    chosen.piece === 'p' || chosen.captured !== undefined ? 0 : state.halfMoveClock + 1;
  const nextFullMove = state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;

  const key = positionKeyFromParts(nextBoard, nextTurn, nextCastling, nextEp);
  const nextCounts = { ...state.positionCounts, [key]: (state.positionCounts[key] ?? 0) + 1 };
  const inCheck = isColorInCheck(nextBoard, nextTurn);

  const next: ChessState = {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant: nextEp,
    halfMoveClock: nextHalfMove,
    fullMoveNumber: nextFullMove,
    fen: `${key} ${nextHalfMove} ${nextFullMove}`,
    positionCounts: nextCounts,
    inCheck,
    status: 'active',
    result: 'ongoing',
    resultReason: '',
    lastMove: null,
  };

  evaluateTerminalStatus(next);
  const isMate = next.status === 'finished' && next.resultReason === 'Checkmate';
  const san = buildSan(chosen, allLegal, inCheck, isMate);
  const uci = `${squareName(chosen.from)}${squareName(chosen.to)}${chosen.promotion ?? ''}`;
  const move: ChessMove = { ...chosen, san, uci };
  next.lastMove = { from: chosen.from, to: chosen.to, san, uci };

  return { next, move };
}

export function applyUciMove(
  state: ChessState,
  uci: string
): { next: ChessState; move: ChessMove } | null {
  if (uci.length < 4) return null;
  const from = parseSquareName(uci.slice(0, 2));
  const to = parseSquareName(uci.slice(2, 4));
  if (from === null || to === null) return null;
  const promo = (uci[4]?.toLowerCase() as PromoPiece | undefined) || undefined;
  return applyChessMove(state, from, to, promo);
}

export function getCapturedPieces(board: (ChessPiece | null)[]): {
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  materialDiff: number; // + favors White
} {
  const startCounts: Record<PieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const curW: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const curB: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  let whiteMat = 0;
  let blackMat = 0;

  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    if (p.color === 'w') {
      curW[p.type]++;
      if (p.type !== 'k') whiteMat += PIECE_VALUES[p.type] / 100;
    } else {
      curB[p.type]++;
      if (p.type !== 'k') blackMat += PIECE_VALUES[p.type] / 100;
    }
  }

  const order: PieceType[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

  for (const t of order) {
    const lostB = Math.max(0, startCounts[t] - curB[t]);
    for (let i = 0; i < lostB; i++) capturedByWhite.push(t);
    const lostW = Math.max(0, startCounts[t] - curW[t]);
    for (let i = 0; i < lostW; i++) capturedByBlack.push(t);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    materialDiff: Math.round(whiteMat - blackMat),
  };
}

// --- Tactical Alpha-Beta AI Engine ---
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 27, 27, 10, 5, 5,
  0, 0, 0, 24, 24, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -22, -22, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

function pstBonus(type: PieceType, color: PieceColor, sq: number): number {
  const idx = color === 'w' ? sq : makeSq(7 - sqRank(sq), sqFile(sq));
  if (type === 'p') return PAWN_PST[idx];
  if (type === 'n') return KNIGHT_PST[idx];
  if (type === 'b') return BISHOP_PST[idx];
  if (type === 'q') return (sqRank(idx) >= 2 && sqRank(idx) <= 5 && sqFile(idx) >= 2 && sqFile(idx) <= 5) ? 10 : 0;
  return 0;
}

function evaluateBoard(state: ChessState): number {
  if (state.status === 'finished') {
    if (state.result === 'white_win') return 99999 - state.fullMoveNumber;
    if (state.result === 'black_win') return -99999 + state.fullMoveNumber;
    return 0;
  }

  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p) continue;
    const val = PIECE_VALUES[p.type] + pstBonus(p.type, p.color, sq);
    score += p.color === 'w' ? val : -val;
  }
  return score;
}

function scoreMoveOrder(m: ChessMove): number {
  let s = 0;
  if (m.captured) s += 10 * PIECE_VALUES[m.captured] - PIECE_VALUES[m.piece];
  if (m.promotion) s += PIECE_VALUES[m.promotion];
  if (m.isCastle) s += 60;
  return s;
}

function alphaBeta(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || state.status === 'finished') {
    return evaluateBoard(state);
  }
  const moves = getAllLegalMoves(state).sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const res = applyChessMove(state, m.from, m.to, m.promotion);
      if (!res) continue;
      const val = alphaBeta(res.next, depth - 1, alpha, beta, false);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const res = applyChessMove(state, m.from, m.to, m.promotion);
      if (!res) continue;
      const val = alphaBeta(res.next, depth - 1, alpha, beta, true);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseChessBotMove(state: ChessState, depth = 2): ChessMove | null {
  if (state.status === 'finished') return null;
  const moves = getAllLegalMoves(state).sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  if (moves.length === 0) return null;

  const maximizing = state.turn === 'w';
  let bestScore = maximizing ? -Infinity : Infinity;
  let bestMoves: ChessMove[] = [];

  for (const m of moves) {
    const res = applyChessMove(state, m.from, m.to, m.promotion);
    if (!res) continue;
    const score = alphaBeta(res.next, Math.max(0, depth - 1), -Infinity, Infinity, !maximizing);
    if (maximizing) {
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [m];
      } else if (score === bestScore) {
        bestMoves.push(m);
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [m];
      } else if (score === bestScore) {
        bestMoves.push(m);
      }
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
}

export interface BoardAdvantage {
  centipawns: number;
  whitePercent: number;
  label: string;
}

export function evaluateBoardAdvantage(state: ChessState): BoardAdvantage {
  const raw = evaluateBoard(state);
  if (Math.abs(raw) > 50000) {
    const whiteWinning = raw > 0;
    return {
      centipawns: whiteWinning ? 9999 : -9999,
      whitePercent: whiteWinning ? 97 : 3,
      label: whiteWinning ? '+M' : '-M',
    };
  }
  const pawns = raw / 100;
  const rounded = Math.abs(pawns) < 0.05 ? 0 : pawns;
  const label = rounded === 0 ? '0.0' : `${rounded > 0 ? '+' : ''}${rounded.toFixed(1)}`;
  const sigmoidShift = 2 / (1 + Math.exp(-raw / 320)) - 1;
  const whitePercent = Math.max(6, Math.min(94, Math.round(50 + 44 * sigmoidShift)));
  return {
    centipawns: raw,
    whitePercent,
    label,
  };
}

export function getBestHintMove(state: ChessState, depth = 2): ChessMove | null {
  if (state.status === 'finished') return null;
  const moves = getAllLegalMoves(state).sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
  if (moves.length === 0) return null;

  const maximizing = state.turn === 'w';
  let bestScore = maximizing ? -Infinity : Infinity;
  let bestMove: ChessMove = moves[0];

  for (const m of moves) {
    const res = applyChessMove(state, m.from, m.to, m.promotion);
    if (!res) continue;
    const score = alphaBeta(res.next, Math.max(0, depth - 1), -Infinity, Infinity, !maximizing);
    if ((maximizing && score > bestScore) || (!maximizing && score < bestScore)) {
      bestScore = score;
      bestMove = m;
    }
  }

  return bestMove;
}
