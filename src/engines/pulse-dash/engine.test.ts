import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePulseDashScore,
  createPulseDashState,
  resetPulseDashAttempt,
  stepPulseDash,
} from './engine';

test('Pulse Dash jump launches cube and rotates mid-air cleanly', () => {
  const state = createPulseDashState('stereo');
  assert.equal(state.grounded, true);

  const ev = stepPulseDash(state, 0.016, { held: true, justPressed: true });
  assert.equal(ev.jumped, true);
  assert.equal(state.grounded, false);
  assert.ok(state.vy > 15);

  stepPulseDash(state, 0.05, { held: false, justPressed: false });
  assert.ok(state.playerY > 0.5);
  assert.ok(state.rotation < 0);
});

test('Pulse Dash jump buffer executes jump immediately on landing', () => {
  const state = createPulseDashState('stereo');
  stepPulseDash(state, 0.016, { held: true, justPressed: true });
  // Advance until near landing and buffer jump slightly early
  for (let i = 0; i < 40; i++) {
    if (state.playerY < 0.8 && state.vy < 0) {
      stepPulseDash(state, 0.016, { held: false, justPressed: true });
      break;
    }
    stepPulseDash(state, 0.016, { held: false, justPressed: false });
  }
  let jumpedAgain = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepPulseDash(state, 0.016, { held: false, justPressed: false });
    if (ev.jumped) jumpedAgain = true;
  }
  assert.equal(jumpedAgain, true);
});

test('Pulse Dash spike collision triggers crash and attempt reset increments attempt', () => {
  const state = createPulseDashState('stereo');
  // Place player just before first spike (x = 18)
  state.playerX = 17.75;
  state.playerY = 0;
  let crashed = false;
  for (let i = 0; i < 8; i++) {
    const ev = stepPulseDash(state, 0.016, { held: false, justPressed: false });
    if (ev.crashed) {
      crashed = true;
      break;
    }
  }
  assert.equal(crashed, true);
  assert.equal(state.crashed, true);

  const nextAttempt = resetPulseDashAttempt(state);
  assert.equal(nextAttempt.attempt, 2);
  assert.equal(nextAttempt.playerX, 0);
  assert.equal(nextAttempt.crashed, false);
});

test('Pulse Dash bounce pad auto-launches cube and score scales with progress', () => {
  const state = createPulseDashState('stereo');
  state.playerX = 73.7;
  state.playerY = 0;
  const ev = stepPulseDash(state, 0.03, { held: false, justPressed: false });
  assert.equal(ev.padTriggered, true);
  assert.ok(state.vy > 20);
  assert.ok(calculatePulseDashScore(state) > 0);
});

test('Pulse Dash transitions into ship mode across portal', () => {
  const state = createPulseDashState('stereo');
  state.playerX = 117.8;
  const ev = stepPulseDash(state, 0.03, { held: true, justPressed: false });
  assert.equal(ev.portalEntered, 'ship');
  assert.equal(state.mode, 'ship');
});
