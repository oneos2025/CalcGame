import test from 'node:test';
import assert from 'node:assert/strict';
import { createCinderLeapState, stepCinderLeap } from './engine';

const idleInput = {
  jumpHeld: false,
  jumpJustPressed: false,
  jumpJustReleased: false,
  dashJustPressed: false,
};

test('runner survives first 3 seconds on starting rooftop without input', () => {
  const state = createCinderLeapState();
  for (let i = 0; i < 180; i++) {
    stepCinderLeap(state, 1 / 60, idleInput);
  }
  assert.equal(state.gameOver, false);
  assert.ok(state.distance > 0);
});

test('coyote time allows jumping shortly after leaving ledge', () => {
  const state = createCinderLeapState();
  state.player.grounded = false;
  state.player.coyoteTimer = 0.08;
  const ev = stepCinderLeap(state, 1 / 60, {
    ...idleInput,
    jumpHeld: true,
    jumpJustPressed: true,
  });
  assert.equal(ev.jumped, true);
  assert.ok(state.player.vy < 0);
});

test('early jump release cuts upward velocity', () => {
  const state = createCinderLeapState();
  stepCinderLeap(state, 1 / 60, { ...idleInput, jumpHeld: true, jumpJustPressed: true });
  const peakVel = state.player.vy;
  stepCinderLeap(state, 1 / 60, { ...idleInput, jumpJustReleased: true });
  assert.ok(state.player.vy > peakVel * 0.6);
});

test('falling below viewport triggers reachable game over', () => {
  const state = createCinderLeapState();
  state.platforms = [];
  state.player.grounded = false;
  state.player.y = state.height + 100;
  const ev = stepCinderLeap(state, 1 / 60, idleInput);
  assert.equal(ev.gameOver, true);
  assert.equal(state.gameOver, true);
});
