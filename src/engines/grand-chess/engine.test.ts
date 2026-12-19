import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChessMove,
  applyUciMove,
  chooseChessBotMove,
  createInitialChessState,
  evaluateBoardAdvantage,
  getAllLegalMoves,
  getBestHintMove,
  getLegalMovesFrom,
  parseFen,
  parseSquareName,
} from './engine';

test('Grand Chess opening position has exactly 20 legal moves for White', () => {
  const state = createInitialChessState();
  const moves = getAllLegalMoves(state);
  assert.equal(moves.length, 20);
  assert.equal(state.turn, 'w');
  assert.equal(state.inCheck, false);
});

test('Grand Chess detects Fool’s Mate checkmate accurately', () => {
  let state = createInitialChessState();
  state = applyUciMove(state, 'f2f3')!.next;
  state = applyUciMove(state, 'e7e5')!.next;
  state = applyUciMove(state, 'g2g4')!.next;
  const mateStep = applyUciMove(state, 'd8h4')!;
  state = mateStep.next;

  assert.equal(mateStep.move.san, 'Qh4#');
  assert.equal(state.status, 'finished');
  assert.equal(state.result, 'black_win');
  assert.equal(state.resultReason, 'Checkmate');
});

test('Grand Chess validates castling, en passant, and pawn promotion', () => {
  // En passant + castling position
  const fen = 'r3k2r/ppp1pppp/8/3pP3/8/8/PPPP1PPP/R3K2R w KQkq d6 0 1';
  const state = parseFen(fen);
  const e5 = parseSquareName('e5')!;
  const d6 = parseSquareName('d6')!;
  const epRes = applyChessMove(state, e5, d6);
  assert.ok(epRes);
  assert.equal(epRes.move.isEnPassant, true);
  // Pawn at d5 (rank 3, file 3 -> sq 27) should be captured
  assert.equal(epRes.next.board[parseSquareName('d5')!], null);

  // Kingside castle for White
  const castleRes = applyUciMove(state, 'e1g1');
  assert.ok(castleRes);
  assert.equal(castleRes.move.san, 'O-O');
  assert.equal(castleRes.next.board[parseSquareName('f1')!]?.type, 'r');

  // Pawn promotion
  const promoState = parseFen('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  const promoMoves = getLegalMovesFrom(promoState, parseSquareName('a7')!);
  assert.equal(promoMoves.length, 4);
  const promoRes = applyUciMove(promoState, 'a7a8q');
  assert.ok(promoRes);
  assert.equal(promoRes.next.board[parseSquareName('a8')!]?.type, 'q');
});

test('Grand Chess tactical AI selects legal forced capture', () => {
  const state = parseFen('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
  const botMove = chooseChessBotMove(state, 2);
  assert.ok(botMove);
  assert.equal(botMove.uci, 'e4d5');
});

test('Grand Chess evaluates board advantage and provides tactical hints', () => {
  const startAdv = evaluateBoardAdvantage(createInitialChessState());
  assert.equal(startAdv.label, '0.0');
  assert.equal(startAdv.whitePercent, 50);

  const queenUpState = parseFen('4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1');
  const queenAdv = evaluateBoardAdvantage(queenUpState);
  assert.ok(queenAdv.centipawns >= 800);
  assert.ok(queenAdv.whitePercent > 80);

  // Forced queen capture hint
  const tacticState = parseFen('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
  const hint = getBestHintMove(tacticState, 2);
  assert.ok(hint);
  assert.equal(hint.uci, 'e4d5');

  // Finished checkmate advantage
  let mate = createInitialChessState();
  mate = applyUciMove(mate, 'f2f3')!.next;
  mate = applyUciMove(mate, 'e7e5')!.next;
  mate = applyUciMove(mate, 'g2g4')!.next;
  mate = applyUciMove(mate, 'd8h4')!.next;
  const mateAdv = evaluateBoardAdvantage(mate);
  assert.equal(mateAdv.label, '-M');
});
