import assert from 'node:assert/strict';
import test from 'node:test';
import { createFourLineState, dropDisc } from '../engines/four-line/engine';
import {
  buildRoomInviteUrl,
  decodeFourLineBoard,
  EMPTY_FOURLINE_BOARD_STRING,
  encodeFourLineBoard,
  generateRoomCode,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  parseInviteParams,
  resolveBenchmarkPairOutcome,
} from './roomLogic';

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
  const brdCode = generateRoomCode('BRD');
  const lineCode = generateRoomCode('LINE');
  const pairCode = generateRoomCode('PAIR');

  assert.match(brdCode, /^BRD-[A-Z0-9]{4}$/);
  assert.match(lineCode, /^LINE-[A-Z0-9]{4}$/);
  assert.match(pairCode, /^PAIR-[A-Z0-9]{4}$/);
  assert.equal(isValidRoomCodeFormat(brdCode), true);
  assert.equal(normalizeRoomCode('  pair-ab12  '), 'PAIR-AB12');
  assert.equal(isValidRoomCodeFormat('ab'), false);
  assert.equal(isValidRoomCodeFormat('PAIR$12'), false);
});

test('buildRoomInviteUrl and parseInviteParams preserve module, room, and autostart', () => {
  const url = buildRoomInviteUrl('https://studio.example.com/', 'four-line', 'LINE-7K2P');
  assert.equal(url, 'https://studio.example.com/?module=four-line&room=LINE-7K2P');

  const parsed = parseInviteParams('?module=four-line&room=line-7k2p&autostart=1');
  assert.deepEqual(parsed, {
    moduleId: 'four-line',
    roomCode: 'LINE-7K2P',
    autostart: true,
  });

  const invalidRoom = parseInviteParams('?module=iron-orbit&room=bad$room');
  assert.equal(invalidRoom.roomCode, null);
});

test('resolveBenchmarkPairOutcome awards higher index in standard modules and lower time in timed modules', () => {
  const standardWin = resolveBenchmarkPairOutcome({
    moduleId: 'iron-orbit',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostValue: 2400,
    guestValue: 3100,
    hostTimeMs: 0,
    guestTimeMs: 0,
  });
  assert.equal(standardWin.result, 'guest_win');
  assert.equal(standardWin.winnerUid, 'u2');

  const tie = resolveBenchmarkPairOutcome({
    moduleId: 'tilesmith',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostValue: 1024,
    guestValue: 1024,
    hostTimeMs: 0,
    guestTimeMs: 0,
  });
  assert.equal(tie.result, 'draw');
  assert.equal(tie.winnerUid, '');

  const timedWin = resolveBenchmarkPairOutcome({
    moduleId: 'apex-circuit',
    hostUid: 'u1',
    guestUid: 'u2',
    hostName: 'Alex',
    guestName: 'Sam',
    hostValue: 1500,
    guestValue: 1500,
    hostTimeMs: 62450,
    guestTimeMs: 68100,
  });
  assert.equal(timedWin.result, 'host_win');
  assert.equal(timedWin.winnerUid, 'u1');
});
