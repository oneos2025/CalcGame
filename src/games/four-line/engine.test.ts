import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseBotColumn, createFourLineState, dropDisc } from './engine';

test('disc drops to lowest empty row and alternates turns', () => {
  const s0 = createFourLineState('tactician');
  const s1 = dropDisc(s0, 3);
  assert.ok(s1);
  assert.equal(s1.board[5][3], 1);
  assert.equal(s1.currentTurn, 2);
});

test('detects horizontal 4 in a row win', () => {
  let state = createFourLineState('casual');
  state = dropDisc(state, 0)!; // P1
  state = dropDisc(state, 0)!; // P2
  state = dropDisc(state, 1)!; // P1
  state = dropDisc(state, 1)!; // P2
  state = dropDisc(state, 2)!; // P1
  state = dropDisc(state, 2)!; // P2
  state = dropDisc(state, 3)!; // P1 wins!
  assert.equal(state.winner, 1);
  assert.equal(state.winningCells.length, 4);
});

test('bot immediately blocks obvious 3-in-a-row threat', () => {
  let state = createFourLineState('tactician');
  state = dropDisc(state, 0)!; // P1 (5,0)
  state = dropDisc(state, 6)!; // P2 (5,6)
  state = dropDisc(state, 1)!; // P1 (5,1)
  state = dropDisc(state, 6)!; // P2 (4,6)
  state = dropDisc(state, 2)!; // P1 (5,2) -> threatens col 3!
  const botCol = chooseBotColumn(state);
  assert.equal(botCol, 3);
});
