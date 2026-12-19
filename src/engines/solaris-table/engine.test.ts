import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_RADIUS,
  INITIAL_BALLS,
  PLAY_CX,
  SHOOTER_DIVIDER_X,
  TILT_LIMIT,
  createSolarisState,
  launchPlungerBall,
  stepSolaris,
} from './engine.ts';

describe('Solaris Table 3D engine', () => {
  it('initializes with 3 balls and 1 ball seated in the shooter lane', () => {
    const state = createSolarisState();
    assert.equal(state.status, 'playing');
    assert.equal(state.ballsRemaining, INITIAL_BALLS);
    assert.equal(state.balls.length, 1);
    assert.equal(state.balls[0].inShooterLane, true);
    assert.equal(state.bumpers.length, 3);
    assert.equal(state.dropTargets.length, 3);
    assert.equal(state.rollovers.length, 3);
  });

  it('launches ball up the shooter lane and smoothly clears the top arch into the main playfield', () => {
    const state = createSolarisState();
    const launched = launchPlungerBall(state, 0.85);
    assert.equal(launched, true);
    assert.ok(state.ballSaveTimer > 0);

    let enteredMainPlayfield = false;
    for (let i = 0; i < 240; i++) {
      stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false });
      const ball = state.balls[0];
      if (!ball) break;
      assert.ok(Number.isFinite(ball.x) && Number.isFinite(ball.y), 'ball position must stay finite');
      assert.ok(ball.x >= -7.3 && ball.x <= 7.3, `ball escaped horizontal bounds: ${ball.x}`);
      if (ball.x < SHOOTER_DIVIDER_X - BALL_RADIUS) {
        enteredMainPlayfield = true;
        assert.equal(ball.inShooterLane, false);
        break;
      }
    }
    assert.equal(enteredMainPlayfield, true, 'launched ball must clear arch into main playfield');
  });

  it('charges and releases plunger via input state', () => {
    const state = createSolarisState();
    for (let i = 0; i < 30; i++) {
      stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: true });
    }
    assert.ok(state.plungerCharge > 0.4, 'plunger should charge while held');
    stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false });
    assert.ok(state.balls[0].vy > 20, 'releasing plunger must propel ball upward');
  });

  it('kicks ball outward and awards score on pop bumper impact', () => {
    const state = createSolarisState();
    const bumper = state.bumpers[0];
    state.balls[0] = {
      id: 99,
      x: bumper.x,
      y: bumper.y + bumper.radius + BALL_RADIUS - 0.05,
      vx: 0,
      vy: -5,
      inShooterLane: false,
      trail: [],
    };
    stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false });
    assert.ok(state.score >= bumper.points, 'score should increase after bumper kick');
    assert.ok(state.balls[0].vy > 5, 'bumper should kick ball upward away from center');
    assert.ok(state.events.some((e) => e.type === 'bumper'));
  });

  it('advances multiplier and triggers multiball when clearing all 3 drop targets', () => {
    const state = createSolarisState();
    state.dropTargets[0].dropped = true;
    state.dropTargets[1].dropped = true;
    const last = state.dropTargets[2];
    const midX = (last.a.x + last.b.x) * 0.5;
    const midY = (last.a.y + last.b.y) * 0.5;
    state.balls[0] = {
      id: 100,
      x: midX + last.normal.x * (BALL_RADIUS - 0.05),
      y: midY + last.normal.y * (BALL_RADIUS - 0.05),
      vx: -last.normal.x * 8,
      vy: -last.normal.y * 8,
      inShooterLane: false,
      trail: [],
    };
    stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false });
    assert.equal(state.bankClears, 1);
    assert.equal(state.multiplier, 2);
    assert.equal(state.multiballActive, true);
    assert.equal(state.balls.length, 2);
    assert.ok(state.events.some((e) => e.type === 'multiball'));
  });

  it('flips upward and imparts upward velocity on active contact', () => {
    const state = createSolarisState();
    state.balls[0] = {
      id: 101,
      x: state.flippers.left.pivot.x + 1.2,
      y: state.flippers.left.pivot.y + 0.1,
      vx: 0,
      vy: -4,
      inShooterLane: false,
      trail: [],
    };
    for (let i = 0; i < 6; i++) {
      stepSolaris(state, 1 / 60, { leftFlipper: true, rightFlipper: false, plungerHold: false });
    }
    assert.ok(state.flippers.left.angle > state.flippers.left.restAngle);
    assert.ok(state.balls[0].vy > 2, `flipper should kick ball upward, got vy=${state.balls[0].vy}`);
  });

  it('triggers tilt after repeated rapid nudges and locks flippers', () => {
    const state = createSolarisState();
    state.balls[0].x = PLAY_CX;
    state.balls[0].y = 12;
    state.balls[0].inShooterLane = false;

    for (let i = 0; i < 4; i++) {
      state.nudgeCooldown = 0;
      stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false, nudgeLeft: true });
    }
    assert.ok(state.tiltHeat >= TILT_LIMIT);
    assert.equal(state.tilted, true);

    stepSolaris(state, 1 / 60, { leftFlipper: true, rightFlipper: true, plungerHold: false });
    assert.equal(state.flippers.left.pressed, false);
    assert.equal(state.flippers.right.pressed, false);
  });

  it('ends session cleanly when all 3 balls drain with ball save expired', () => {
    const state = createSolarisState();
    for (let b = 0; b < INITIAL_BALLS; b++) {
      state.ballSaveTimer = 0;
      state.balls = [
        { id: 200 + b, x: PLAY_CX, y: 0.2, vx: 0, vy: -8, inShooterLane: false, trail: [] },
      ];
      stepSolaris(state, 1 / 60, { leftFlipper: false, rightFlipper: false, plungerHold: false });
    }
    assert.equal(state.status, 'ended');
    assert.equal(state.ballsRemaining, 0);
    assert.ok(state.events.some((e) => e.type === 'end'));
  });
});
