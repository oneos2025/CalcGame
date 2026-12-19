import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_HALF_W,
  INITIAL_LIVES,
  PADDLE_BASE_W,
  PADDLE_WIDE_W,
  PADDLE_Y,
  STRATA_STAGES,
  applyPowerUp,
  createStrataState,
  launchDockedSpheres,
  stepStrata,
} from './engine.ts';

describe('Strata Breaker 3D engine', () => {
  it('loads all 6 handcrafted stages with breakable bricks', () => {
    assert.equal(STRATA_STAGES.length, 6);
    for (let i = 0; i < STRATA_STAGES.length; i++) {
      const s = createStrataState(i);
      const breakable = s.bricks.filter((b) => b.kind !== 'pillar');
      assert.ok(breakable.length >= 10, `stage ${i} should have >=10 breakable bricks`);
    }
  });

  it('launches docked sphere and reflects off side walls and paddle cleanly', () => {
    const state = createStrataState(0);
    assert.equal(state.spheres[0].stuckToPaddle, true);
    const launched = launchDockedSpheres(state);
    assert.equal(launched, true);
    assert.equal(state.spheres[0].stuckToPaddle, false);
    assert.ok(state.spheres[0].vy > 6);

    for (let i = 0; i < 180; i++) {
      stepStrata(state, 1 / 60, { targetPaddleX: state.spheres[0]?.x ?? 0 });
      for (const sp of state.spheres) {
        assert.ok(sp.x >= -ARENA_HALF_W && sp.x <= ARENA_HALF_W);
        assert.ok(Number.isFinite(sp.x) && Number.isFinite(sp.y));
      }
    }
  });

  it('chain-detonates volatile amber bricks and damages adjacent neighbors', () => {
    const state = createStrataState(0);
    const volatile = state.bricks.find((b) => b.kind === 'volatile');
    assert.ok(volatile, 'stage 0 should include a volatile brick');

    // Place sphere moving upward directly into volatile brick
    state.spheres = [
      {
        id: 999,
        x: volatile.x,
        y: volatile.y - volatile.h * 0.5 - 0.1,
        vx: 0,
        vy: 14,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const beforeAlive = state.bricks.filter((b) => b.alive).length;
    stepStrata(state, 1 / 60, {});
    const afterAlive = state.bricks.filter((b) => b.alive).length;
    assert.equal(volatile.alive, false);
    assert.ok(beforeAlive - afterAlive >= 2, 'explosion must destroy volatile brick plus neighbors');
    assert.ok(state.events.some((e) => e.type === 'explosion'));
  });

  it('applies multi, wide, pierce, laser, slow, and shield power-ups properly', () => {
    const state = createStrataState(0);
    launchDockedSpheres(state);

    applyPowerUp(state, 'multi');
    assert.equal(state.spheres.length, 3);

    applyPowerUp(state, 'wide');
    assert.equal(state.paddleWidth, PADDLE_WIDE_W);
    assert.ok(state.wideTimer > 0);

    applyPowerUp(state, 'pierce');
    assert.ok(state.pierceTimer > 0);

    applyPowerUp(state, 'laser');
    assert.ok(state.laserTimer > 0);
    stepStrata(state, 1 / 60, { launchOrFire: true });
    assert.equal(state.lasers.length, 2);

    applyPowerUp(state, 'slow');
    assert.ok(state.slowTimer > 0);

    applyPowerUp(state, 'shield');
    assert.equal(state.shieldHitsLeft, 3);

    // Wide reverts when timer expires
    state.wideTimer = 0.01;
    stepStrata(state, 0.02, {});
    assert.equal(state.paddleWidth, PADDLE_BASE_W);
  });

  it('bounces sphere off active shield barrier instead of draining', () => {
    const state = createStrataState(0);
    applyPowerUp(state, 'shield');
    state.spheres = [
      { id: 50, x: 0, y: 0.9, vx: 0, vy: -10, stuckToPaddle: false, stuckOffsetX: 0, trail: [] },
    ];
    for (let i = 0; i < 6; i++) {
      stepStrata(state, 1 / 60, { targetPaddleX: 6 }); // keep paddle out of the way
    }
    assert.equal(state.lives, INITIAL_LIVES);
    assert.ok(state.spheres[0].vy > 0);
    assert.equal(state.shieldHitsLeft, 2);
  });

  it('advances stage on clear and marks victory after final stage 6', () => {
    const state = createStrataState(STRATA_STAGES.length - 1);
    const breakables = state.bricks.filter((b) => b.kind !== 'pillar');
    for (let i = 1; i < breakables.length; i++) {
      breakables[i].alive = false;
    }
    const last = breakables[0];
    last.hp = 1;
    state.spheres = [
      { id: 77, x: last.x, y: last.y - 0.35, vx: 0, vy: 12, stuckToPaddle: false, stuckOffsetX: 0, trail: [] },
    ];
    stepStrata(state, 1 / 60, { targetPaddleX: 0 });
    assert.equal(state.status, 'won');
    assert.ok(state.events.some((e) => e.type === 'victory'));
  });

  it('ends run when all 3 lives drain', () => {
    const state = createStrataState(0);
    for (let i = 0; i < INITIAL_LIVES; i++) {
      state.spheres = [
        { id: 300 + i, x: 0, y: -0.6, vx: 0, vy: -5, stuckToPaddle: false, stuckOffsetX: 0, trail: [] },
      ];
      stepStrata(state, 1 / 60, { targetPaddleX: 5 });
    }
    assert.equal(state.status, 'ended');
    assert.equal(state.lives, 0);
    assert.ok(state.events.some((e) => e.type === 'end'));
    assert.ok(state.paddleX >= -ARENA_HALF_W && PADDLE_Y > 0);
  });
});
