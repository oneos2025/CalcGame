import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isSwitchProControllerId,
  normalizeStickVector,
  readDPad,
} from './gamepad';

test('identifies Nintendo Switch Pro Controller USB device strings', () => {
  assert.equal(
    isSwitchProControllerId('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'),
    true
  );
  assert.equal(isSwitchProControllerId('Nintendo Co., Ltd. Pro Controller (057e:2009)'), true);
  assert.equal(isSwitchProControllerId('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)'), false);
});

test('filters Switch Pro USB resting drift inside deadzone and rescales outer 0.84 rim to 1.0', () => {
  const drift = normalizeStickVector(0.09, -0.07, 0.18, 0.84);
  assert.deepEqual(drift, { x: 0, y: 0 });

  const fullRight = normalizeStickVector(0.84, 0, 0.18, 0.84);
  assert.ok(Math.abs(fullRight.x - 1) < 1e-6);
  assert.equal(fullRight.y, 0);

  const clampedOver = normalizeStickVector(0.95, 0, 0.18, 0.84);
  assert.ok(Math.abs(clampedOver.x - 1) < 1e-6);

  const half = normalizeStickVector(0.51, 0, 0.18, 0.84);
  assert.ok(Math.abs(half.x - 0.5) < 1e-6);
});

test('reads digital D-pad and raw USB HID hat switch fallback cleanly', () => {
  const fakeStandardPad = {
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: i === 14, // D-Pad Left
      touched: false,
      value: i === 14 ? 1 : 0,
    })),
  } as unknown as Gamepad;
  assert.deepEqual(readDPad(fakeStandardPad), { x: -1, y: 0 });

  const fakeRawHatPad = {
    mapping: '',
    axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -0.43], // East on DirectInput hat
    buttons: [],
  } as unknown as Gamepad;
  assert.deepEqual(readDPad(fakeRawHatPad), { x: 1, y: 0 });
});
