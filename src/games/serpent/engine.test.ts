import test from 'node:test';
import assert from 'node:assert/strict';
import { createSerpentState, queueSerpentDirection, stepSerpent } from './engine.ts';

test('snake starts paused safely and ignores instant 180-degree reversal', () => {
  const state = createSerpentState(false, () => 0.2);
  stepSerpent(state, 0.5, () => 0.2);
  assert.equal(state.gameOver, false);
  assert.equal(state.started, false);

  // Left reverses into initial body, should be rejected
  assert.equal(queueSerpentDirection(state, 'left'), false);
  assert.equal(queueSerpentDirection(state, 'up'), true);
  assert.equal(state.started, true);
});

function advanceOneStep(state: ReturnType<typeof createSerpentState>, rng = () => 0.2) {
  let merged = { ateApple: false, ateBonus: false, died: false, stepped: false };
  for (let i = 0; i < 6; i++) {
    const ev = stepSerpent(state, 0.04, rng);
    merged = {
      ateApple: merged.ateApple || ev.ateApple,
      ateBonus: merged.ateBonus || ev.ateBonus,
      died: merged.died || ev.died,
      stepped: merged.stepped || ev.stepped,
    };
    if (merged.stepped || merged.died) break;
  }
  return merged;
}

test('eating apple grows snake, awards 10 points, and speeds up slightly', () => {
  const state = createSerpentState(false, () => 0.1);
  state.started = true;
  const head = state.snake[0];
  state.food = { x: head.x + 1, y: head.y };
  const initialLen = state.snake.length;
  const initialInterval = state.stepInterval;

  const ev = advanceOneStep(state, () => 0.8);
  assert.equal(ev.ateApple, true);
  assert.equal(state.score, 10);
  assert.equal(state.snake.length, initialLen + 1);
  assert.ok(state.stepInterval < initialInterval);
});

test('wall wrap wraps snake around boundaries when enabled and collides when disabled', () => {
  const wrapped = createSerpentState(true, () => 0.2);
  wrapped.started = true;
  wrapped.snake[0] = { x: wrapped.gridSize - 1, y: 5 };
  wrapped.dir = 'right';
  advanceOneStep(wrapped, () => 0.2);
  assert.equal(wrapped.gameOver, false);
  assert.equal(wrapped.snake[0].x, 0);

  const walled = createSerpentState(false, () => 0.2);
  walled.started = true;
  walled.snake[0] = { x: walled.gridSize - 1, y: 5 };
  walled.dir = 'right';
  const ev = advanceOneStep(walled, () => 0.2);
  assert.equal(ev.died, true);
  assert.equal(walled.gameOver, true);
});
