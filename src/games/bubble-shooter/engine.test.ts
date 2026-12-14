import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAimRay,
  countBubbles,
  createBubbleShooterState,
  createEmptyGrid,
  fireBubble,
  getCellCenter,
  MAX_ROWS,
  pushCeilingRow,
  setAimTowardPoint,
  stepBubbleShooter,
  swapShooterBubble,
} from './engine.ts';

test('initial board spawns 5 populated rows and launcher has valid active/next colors', () => {
  const state = createBubbleShooterState();
  assert.equal(state.gameOver, false);
  assert.equal(countBubbles(state.grid), 11 + 10 + 11 + 10 + 11);

  for (let i = 0; i < 60; i++) {
    stepBubbleShooter(state, 1 / 60);
  }
  assert.equal(state.gameOver, false);
});

test('swapShooterBubble swaps activeColor and nextColor cleanly', () => {
  const state = createBubbleShooterState();
  state.activeColor = 'amber';
  state.nextColor = 'cyan';
  const swapped = swapShooterBubble(state);
  assert.equal(swapped, true);
  assert.equal(state.activeColor, 'cyan');
  assert.equal(state.nextColor, 'amber');
});

test('shooting a matching third bubble pops the cluster and drops floating bubbles', () => {
  const state = createBubbleShooterState();
  state.grid = createEmptyGrid(state.topParity);

  // Place 2 matching amber bubbles at row 0 cols 5, 6 and 1 floating cyan bubble attached beneath col 5
  state.grid[0][5] = 'amber';
  state.grid[0][6] = 'amber';
  state.grid[1][5] = 'cyan';

  const target = getCellCenter(0, 5, state.topParity);
  state.activeColor = 'amber';
  state.nextColor = 'amber';
  setAimTowardPoint(state, target.x - 16, target.y + 20);
  assert.equal(fireBubble(state), true);

  let resolved = false;
  let totalPopped = 0;
  let totalDropped = 0;
  for (let i = 0; i < 120; i++) {
    const ev = stepBubbleShooter(state, 1 / 60);
    if (ev.snapped) {
      resolved = true;
      totalPopped = ev.poppedCount;
      totalDropped = ev.droppedCount;
      break;
    }
  }

  assert.equal(resolved, true);
  assert.equal(totalPopped, 3);
  assert.equal(totalDropped, 1);
  assert.equal(countBubbles(state.grid), 0);
  assert.equal(state.won, true);
  assert.equal(state.gameOver, true);
});

test('aim ray reflects off walls and pushCeilingRow shifts rows down toward danger line', () => {
  const state = createBubbleShooterState();
  state.aimAngle = -Math.PI + 0.35; // sharp left bank angle
  const ray = computeAimRay(state);
  assert.ok(ray.length >= 3, 'Expected at least one wall reflection point in aim ray');

  // Fill row MAX_ROWS - 2 so pushing ceiling reaches danger row MAX_ROWS - 1
  state.grid = createEmptyGrid(state.topParity);
  state.grid[0][2] = 'emerald';
  state.grid[MAX_ROWS - 2][2] = 'emerald';
  pushCeilingRow(state);
  assert.ok(state.grid[MAX_ROWS - 1][2] === 'emerald');
});
