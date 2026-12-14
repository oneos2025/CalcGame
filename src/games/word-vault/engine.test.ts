import test from 'node:test';
import assert from 'node:assert/strict';
import {
  backspaceWordLetter,
  createWordVaultState,
  evaluateGuess,
  revealWordHint,
  submitWordGuess,
  typeWordLetter,
} from './engine.ts';

test('evaluateGuess handles duplicate letters accurately in two passes', () => {
  // Target APPLE, Guess ALLEY: A=correct, L(1)=present, L(2)=absent, E=present, Y=absent
  const res = evaluateGuess('ALLEY', 'APPLE');
  assert.deepEqual(res, ['correct', 'present', 'absent', 'present', 'absent']);
});

test('typing, backspacing, and winning awards score and increments streak', () => {
  let state = createWordVaultState(0, 0);
  state = { ...state, targetWord: 'SPARK' };
  for (const ch of ['S', 'P', 'A', 'R', 'X']) {
    state = typeWordLetter(state, ch);
  }
  state = backspaceWordLetter(state);
  state = typeWordLetter(state, 'K');
  const res = submitWordGuess(state);
  assert.equal(res.accepted, true);
  assert.equal(res.wonNow, true);
  assert.equal(res.state.streak, 1);
  assert.ok(res.state.score >= 1000);
});

test('6 wrong guesses ends round cleanly and reveals target word', () => {
  let state = createWordVaultState(2, 500);
  state = { ...state, targetWord: 'TIGER' };
  for (let i = 0; i < 6; i++) {
    for (const ch of 'APPLE') {
      state = typeWordLetter(state, ch);
    }
    state = submitWordGuess(state).state;
  }
  assert.equal(state.gameOver, true);
  assert.equal(state.won, false);
  assert.equal(state.streak, 0);
  assert.match(state.notice ?? '', /TIGER/);
});

test('revealWordHint exposes an unguessed letter once per round', () => {
  let state = createWordVaultState();
  state = { ...state, targetWord: 'COMET' };
  state = revealWordHint(state);
  assert.equal(state.hintUsed, true);
  assert.match(state.notice ?? '', /Letter 1 is "C"/);
});
