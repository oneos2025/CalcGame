import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRumbleParams,
  isSwitchProControllerId,
  normalizeStickVector,
} from './gamepad.ts';

describe('Switch Pro Controller & Rumble utilities', () => {
  it('identifies Switch Pro USB vendor/product strings accurately', () => {
    assert.equal(isSwitchProControllerId('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'), true);
    assert.equal(isSwitchProControllerId('Nintendo Co., Ltd. Pro Controller'), true);
    assert.equal(isSwitchProControllerId('Xbox Wireless Controller'), false);
  });

  it('rescales Switch Pro thumbstick vectors cleanly outside deadzone', () => {
    assert.deepEqual(normalizeStickVector(0.08, -0.09), { x: 0, y: 0 });
    const fullRight = normalizeStickVector(0.84, 0);
    assert.ok(Math.abs(fullRight.x - 1) < 1e-6);
    assert.ok(Math.abs(fullRight.y) < 1e-6);
  });

  it('returns distinct bounded dual-rumble profiles per preset', () => {
    const presets = ['light', 'hit', 'explosion', 'boost', 'damage', 'win'] as const;
    for (const preset of presets) {
      const p = computeRumbleParams(preset);
      assert.ok(p.duration >= 40 && p.duration <= 400);
      assert.ok(p.strongMagnitude >= 0 && p.strongMagnitude <= 1);
      assert.ok(p.weakMagnitude >= 0 && p.weakMagnitude <= 1);
    }
    assert.ok(computeRumbleParams('explosion').strongMagnitude > computeRumbleParams('light').strongMagnitude);
    assert.ok(computeRumbleParams('boost').weakMagnitude > computeRumbleParams('boost').strongMagnitude);
  });
});
