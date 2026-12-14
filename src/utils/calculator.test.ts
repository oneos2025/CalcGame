import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCalculatorState,
  inputBackspace,
  inputDecimal,
  inputDigit,
  inputEquals,
  inputOperator,
  inputUnary,
  memoryOp,
} from './calculator';

test('performs multi-digit multiplication and records tape entry', () => {
  let s = createCalculatorState();
  s = inputDigit(s, '7');
  s = inputOperator(s, '×');
  s = inputDigit(s, '6');
  s = inputEquals(s);
  assert.equal(s.display, '42');
  assert.equal(s.tape.length, 1);
  assert.equal(s.tape[0].expression, '7 × 6');
  assert.equal(s.tape[0].result, '42');
});

test('handles decimals, backspace, and division by zero safely', () => {
  let s = createCalculatorState();
  s = inputDigit(s, '5');
  s = inputDecimal(s);
  s = inputDigit(s, '2');
  s = inputBackspace(s);
  assert.equal(s.display, '5.');
  s = inputOperator(s, '÷');
  s = inputDigit(s, '0');
  s = inputEquals(s);
  assert.equal(s.hasError, true);
  assert.equal(s.display, 'Error');
});

test('supports memory register and unary square root', () => {
  let s = createCalculatorState();
  s = inputDigit(s, '9');
  s = inputUnary(s, 'sqrt');
  assert.equal(s.display, '3');
  s = memoryOp(s, 'M+');
  s = inputDigit(s, '5');
  s = memoryOp(s, 'M+');
  s = memoryOp(s, 'MR');
  assert.equal(s.display, '8');
});

test('entering 2048 and pressing equals flags unlockCodeTriggered cleanly', () => {
  let s = createCalculatorState();
  s = inputDigit(s, '2');
  s = inputDigit(s, '0');
  s = inputDigit(s, '4');
  s = inputDigit(s, '8');
  s = inputEquals(s);
  assert.equal(s.display, '2048');
  assert.equal(s.unlockCodeTriggered, true);
});
