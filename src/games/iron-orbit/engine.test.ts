import test from 'node:test';
import assert from 'node:assert/strict';
import { createIronOrbitState, spawnEnemyAtEdge, stepIronOrbit } from './engine';

const idleInput = {
  moveX: 0,
  moveY: 0,
  aimX: 800,
  aimY: 380,
  fireHeld: false,
  dashJustPressed: false,
};

test('player survives opening 3 seconds without input', () => {
  const state = createIronOrbitState();
  for (let i = 0; i < 180; i++) {
    stepIronOrbit(state, 1 / 60, idleInput);
  }
  assert.equal(state.gameOver, false);
  assert.equal(state.player.hp, state.player.maxHp);
});

test('firing spawns player bullets and kills enemy with hitstop and score', () => {
  const state = createIronOrbitState();
  state.enemies = [];
  const enemy = spawnEnemyAtEdge(state, 'swarmer', 0.25);
  enemy.x = state.player.x + 120;
  enemy.y = state.player.y;
  enemy.hp = 1;

  const fireInput = { ...idleInput, aimX: enemy.x, aimY: enemy.y, fireHeld: true };
  let killed = false;
  for (let i = 0; i < 40; i++) {
    const ev = stepIronOrbit(state, 1 / 60, fireInput);
    if (ev.kill) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true);
  assert.ok(state.score > 0);
  assert.ok(state.hitstopTimer > 0);
});

test('dash buffers input and triggers invulnerability window', () => {
  const state = createIronOrbitState();
  const ev = stepIronOrbit(state, 1 / 60, {
    ...idleInput,
    moveX: 1,
    moveY: 0,
    dashJustPressed: true,
  });
  assert.equal(ev.dash, true);
  assert.ok(state.player.dashTimer > 0);
  assert.ok(state.player.invulnTimer > 0);
});

test('dt clamping prevents teleportation on huge frame delta', () => {
  const state = createIronOrbitState();
  const startX = state.player.x;
  stepIronOrbit(state, 5.0, { ...idleInput, moveX: 1, moveY: 0 });
  assert.ok(state.player.x - startX < 30);
});
