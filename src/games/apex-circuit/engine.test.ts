import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHECKPOINT_SEGMENTS,
  createApexCircuitState,
  findNearestTrackSample,
  stepApexCircuit,
  TRACK_HALF_WIDTH,
  TRACK_POINTS,
} from './engine';

const idleInput = {
  throttle: false,
  brake: false,
  steerLeft: false,
  steerRight: false,
  boost: false,
};

test('car spawns cleanly on open track straight and survives idle without penalty', () => {
  const state = createApexCircuitState();
  const sample = findNearestTrackSample(state.car.x, state.car.y);
  assert.ok(sample.dist < 10);
  assert.equal(state.car.onTrack, true);

  for (let i = 0; i < 180; i++) {
    stepApexCircuit(state, 1 / 60, idleInput);
  }
  assert.equal(state.finished, false);
  assert.equal(state.raceStarted, false);
});

test('throttle accelerates car forward and boost increases speed', () => {
  const s1 = createApexCircuitState();
  for (let i = 0; i < 60; i++) {
    stepApexCircuit(s1, 1 / 60, { ...idleInput, throttle: true });
  }
  const normalSpeed = s1.car.speed;
  assert.ok(normalSpeed > 250);

  const s2 = createApexCircuitState();
  for (let i = 0; i < 60; i++) {
    stepApexCircuit(s2, 1 / 60, { ...idleInput, throttle: true, boost: true });
  }
  assert.ok(s2.car.speed > normalSpeed);
});

test('outer guardrail clamps car inside racing corridor', () => {
  const state = createApexCircuitState();
  state.car.x += 500;
  state.car.vx = 300;
  stepApexCircuit(state, 1 / 60, { ...idleInput, throttle: true });
  const nearest = findNearestTrackSample(state.car.x, state.car.y);
  assert.ok(nearest.dist <= TRACK_HALF_WIDTH + 54);
});

test('completing all checkpoints and crossing finish line advances laps and finishes race', () => {
  const state = createApexCircuitState();
  state.raceStarted = true;
  state.totalTime = 15;
  state.currentLapTime = 15;

  for (let lap = 1; lap <= 3; lap++) {
    for (const cpSeg of CHECKPOINT_SEGMENTS) {
      state.car.x = TRACK_POINTS[cpSeg].x;
      state.car.y = TRACK_POINTS[cpSeg].y;
      stepApexCircuit(state, 1 / 60, { ...idleInput, throttle: true });
    }
    // Position just before end of track, then step across finish line
    const preFinish = TRACK_POINTS[TRACK_POINTS.length - 3];
    state.car.x = preFinish.x;
    state.car.y = preFinish.y;
    state.lastSegIndex = TRACK_POINTS.length - 3;

    state.car.x = TRACK_POINTS[2].x;
    state.car.y = TRACK_POINTS[2].y;
    const ev = stepApexCircuit(state, 1 / 60, { ...idleInput, throttle: true });
    assert.equal(ev.lapCompleted, true);
    if (lap === 3) {
      assert.equal(ev.raceFinished, true);
      assert.equal(state.finished, true);
    }
  }
  assert.equal(state.lapTimes.length, 3);
  assert.ok(state.bestLapTime !== null && state.bestLapTime > 0);
});

test('rival racers advance along circuit once race starts and standing remains valid', () => {
  const state = createApexCircuitState();
  assert.equal(state.rivals.length, 5);
  assert.equal(state.position, 6);
  const startRivalDist = state.rivals[0].dist;

  for (let i = 0; i < 90; i++) {
    stepApexCircuit(state, 1 / 60, { ...idleInput, throttle: true });
  }
  assert.notEqual(state.rivals[0].dist, startRivalDist);
  assert.ok(state.position >= 1 && state.position <= 6);
});
