import assert from 'node:assert/strict';
import test from 'node:test';
import { createFourLineState, dropDisc } from '../games/four-line/engine';
import {
  buildRoomInviteUrl,
  decodeFourLineBoard,
  EMPTY_FOURLINE_BOARD_STRING,
  encodeFourLineBoard,
  generateRoomCode,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  parseInviteParams,
  resolveScoreDuelOutcome,
} from './multiplayerLogic';

test('encodeFourLineBoard and decodeFourLineBoard roundtrip cleanly', () => {
  let st = createFourLineState('tactician');
  st = dropDisc(st, 3)!;
  st = dropDisc(st, 3)!;
  st = dropDisc(st, 0)!;

  const encoded = encodeFourLineBoard(st.board);
  assert.equal(encoded.length, EMPTY_FOURLINE_BOARD_STRING.length);

  const decoded = decodeFourLineBoard(encoded);
  assert.deepEqual(decoded, st.board);
});

test('decodeFourLineBoard handles empty or short strings gracefully', () => {
  const board = decodeFourLineBoard('');
  assert.equal(board.length, 6);
  assert.equal(board[0].length, 7);
  assert.equal(board[5][6], 0);
});

test('room code generation, normalization, and validation work', () => {
  const chessCode = generateRoomCode('CHESS');
  const lineCode = generateRoomCode('LINE');
  const duelCode = generateRoomCode('DUEL');

  assert.match(chessCode, /^CHESS-[A-Z0-9]{4}$/);
  assert.match(lineCode, /^LINE-[A-Z0-9]{4}$/);
  assert.match(duelCode, /^DUEL-[A-Z0-9]{4}$/);
  assert.equal(isValidRoomCodeFormat(chessCode), true);
  assert.equal(normalizeRoomCode('  duel-ab12  '), 'DUEL-AB12');
  assert.equal(isValidRoomCodeFormat('ab'), false);
  assert.equal(isValidRoomCodeFormat('DUEL$12'), false);
});

test('buildRoomInviteUrl and parseInviteParams preserve game, room, and autostart', () => {
  const url = buildRoomInviteUrl('https://arcade.example.com/', 'four-line', 'LINE-7K2P');
  assert.equal(url, 'https://arcade.example.com/?game=four-line&room=LINE-7K2P');

  const parsed = parseInviteParams('?game=four-line&room=line-7k2p&autostart=1');
  assert.deepEqual(parsed, {
    gameId: 'four-line',
    roomCode: 'LINE-7K2P',
    autostart: true,
  });

  const invalidRoom = parseInviteParams('?game=iron-orbit&room=bad$room');
  assert.equal(invalidRoom.roomCode, null);
});

test('resolveScoreDuelOutcome awards higher score in arcade games and lower time in time-trial racers', () => {
  const arcadeWin = resolveScoreDuelOutcome({
    gameId: 'iron-orbit',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostScore: 2400,
    guestScore: 3100,
    hostTimeMs: 0,
    guestTimeMs: 0,
  });
  assert.equal(arcadeWin.result, 'guest_win');
  assert.equal(arcadeWin.winnerUid, 'u2');

  const tie = resolveScoreDuelOutcome({
    gameId: 'tilesmith',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostScore: 1024,
    guestScore: 1024,
    hostTimeMs: 0,
    guestTimeMs: 0,
  });
  assert.equal(tie.result, 'draw');
  assert.equal(tie.winnerUid, '');

  const timeTrialWin = resolveScoreDuelOutcome({
    gameId: 'apex-circuit',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostScore: 1500,
    guestScore: 1500,
    hostTimeMs: 62450,
    guestTimeMs: 68100,
  });
  assert.equal(timeTrialWin.result, 'host_win');
  assert.equal(timeTrialWin.winnerUid, 'u1');
});
