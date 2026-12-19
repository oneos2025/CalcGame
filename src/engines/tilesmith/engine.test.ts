import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTilesmithMove,
  canMoveGrid,
  createEmptyGrid,
  createTilesmithState,
  undoTilesmithMove,
} from './engine';

test('initial state spawns exactly 2 tiles', () => {
  const state = createTilesmithState(() => 0.1);
  let count = 0;
  for (const row of state.grid) {
    for (const cell of row) {
      if (cell) count++;
    }
  }
  assert.equal(count, 2);
  assert.equal(state.score, 0);
});

test('sliding left merges matching adjacent pairs once per move and adds score', () => {
  const state = createTilesmithState(() => 0.1);
  state.grid = createEmptyGrid();
  state.grid[0][0] = { id: 1, value: 4 };
  state.grid[0][1] = { id: 2, value: 4 };
  state.grid[0][2] = { id: 3, value: 4 };
  state.grid[0][3] = { id: 4, value: 4 };

  const res = applyTilesmithMove(state, 'left', () => 0.99);
  assert.equal(res.moved, true);
  assert.equal(res.mergedCount, 2);
  assert.equal(res.state.grid[0][0]?.value, 8);
  assert.equal(res.state.grid[0][1]?.value, 8);
  assert.equal(res.state.score, 16);
});

test('undo restores previous board and score', () => {
  const state = createTilesmithState(() => 0.1);
  state.grid = createEmptyGrid();
  state.grid[0][0] = { id: 1, value: 2 };
  state.grid[0][1] = { id: 2, value: 2 };
  const moved = applyTilesmithMove(state, 'left', () => 0.2).state;
  assert.equal(moved.score, 4);
  const undone = undoTilesmithMove(moved);
  assert.equal(undone.score, 0);
  assert.equal(undone.grid[0][0]?.value, 2);
  assert.equal(undone.grid[0][1]?.value, 2);
});

test('canMoveGrid detects full locked board as session end', () => {
  const grid = createEmptyGrid();
  let val = 2;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      grid[r][c] = { id: r * 4 + c + 1, value: val };
      val = val * 2;
    }
  }
  assert.equal(canMoveGrid(grid), false);
});

test('sliding preserves tile identity and returns scoreDelta and origin coords', () => {
  const state = createTilesmithState(() => 0.1);
  state.grid = createEmptyGrid();
  state.grid[0][3] = { id: 42, value: 2 };
  const res = applyTilesmithMove(state, 'left', () => 0.1);
  assert.equal(res.moved, true);
  assert.equal(res.scoreDelta, 0);
  assert.equal(res.state.grid[0][0]?.id, 42);
  assert.equal(res.state.grid[0][0]?.fromRow, 0);
  assert.equal(res.state.grid[0][0]?.fromCol, 3);
});
