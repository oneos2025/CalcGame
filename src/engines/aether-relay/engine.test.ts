import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AETHER_LEVELS,
  createAetherState,
  findAetherHint,
  getParStars,
  reflectDir,
  rotateOptic,
  undoAetherMove,
} from './engine.ts';

describe('Aether Relay 3D engine', () => {
  it('reflects beam directions accurately on slash and backslash mirrors', () => {
    assert.equal(reflectDir('E', 'slash'), 'N');
    assert.equal(reflectDir('N', 'slash'), 'E');
    assert.equal(reflectDir('W', 'slash'), 'S');
    assert.equal(reflectDir('S', 'slash'), 'W');

    assert.equal(reflectDir('E', 'backslash'), 'S');
    assert.equal(reflectDir('S', 'backslash'), 'E');
    assert.equal(reflectDir('W', 'backslash'), 'N');
    assert.equal(reflectDir('N', 'backslash'), 'W');
  });

  it('has 8 handcrafted levels that are ALL unsolved at start and 100% solved by canonical solutions', () => {
    assert.equal(AETHER_LEVELS.length, 8);

    for (let i = 0; i < AETHER_LEVELS.length; i++) {
      const state = createAetherState(i);
      assert.equal(state.solved, false, `level ${i + 1} (${state.level.name}) should start unsolved`);
      assert.ok(state.level.solution.length > 0, `level ${i + 1} must define a canonical solution`);

      for (const step of state.level.solution) {
        const cell = state.cells.find((c) => c.x === step.x && c.y === step.y);
        assert.ok(cell, `level ${i + 1} solution cell (${step.x},${step.y}) must exist`);
        if (cell.angle !== step.angle) {
          const rotated = rotateOptic(state, step.x, step.y);
          assert.equal(rotated, true, `level ${i + 1} cell (${step.x},${step.y}) must be rotatable`);
        }
      }

      assert.equal(
        state.solved,
        true,
        `level ${i + 1} (${state.level.name}) failed canonical solution: ${state.litTargetCount}/${state.totalTargetCount} targets lit (${JSON.stringify(state.targetMasks)})`,
      );
      assert.ok(
        state.moves <= state.level.par,
        `level ${i + 1} solution moves (${state.moves}) exceeded par (${state.level.par})`,
      );
    }
  });

  it('supports additive amber + cyan = emerald wavelength mixing', () => {
    const lvl4 = createAetherState(3);
    for (const step of lvl4.level.solution) {
      const c = lvl4.cells.find((cell) => cell.x === step.x && cell.y === step.y);
      if (c && c.angle !== step.angle) rotateOptic(lvl4, step.x, step.y);
    }
    const emeraldKey = '4,2';
    assert.equal(lvl4.targetMasks[emeraldKey], 3, 'emerald crystal should receive both amber (1) and cyan (2)');
    assert.equal(lvl4.solved, true);
  });

  it('supports undo, hint detection, and par star ratings', () => {
    const state = createAetherState(0);
    const hint = findAetherHint(state);
    assert.ok(hint, 'unsolved level should return a hint cell');
    const prevAngle = state.cells.find((c) => c.x === hint.x && c.y === hint.y)?.angle;

    rotateOptic(state, hint.x, hint.y);
    assert.equal(state.moves, 1);
    const nextAngle = state.cells.find((c) => c.x === hint.x && c.y === hint.y)?.angle;
    assert.notEqual(nextAngle, prevAngle);

    const undone = undoAetherMove(state);
    assert.equal(undone, true);
    assert.equal(state.moves, 0);
    assert.equal(state.cells.find((c) => c.x === hint.x && c.y === hint.y)?.angle, prevAngle);

    assert.equal(getParStars(2, 2), 3);
    assert.equal(getParStars(4, 2), 2);
    assert.equal(getParStars(6, 2), 1);
  });
});
