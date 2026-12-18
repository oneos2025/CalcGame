import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyRecords } from './scores.ts';
import {
  ARCADE_THEMES,
  createInitialProgression,
  evaluateProgressionRun,
  getDailyChallengesForDate,
  getUnlockedThemes,
} from './progression.ts';

describe('Progression, Daily Challenges & Unlockable Themes', () => {
  it('generates deterministic 3-slot daily challenges for a date', () => {
    const a = getDailyChallengesForDate('2026-12-18');
    const b = getDailyChallengesForDate('2026-12-18');
    assert.equal(a.length, 3);
    assert.deepEqual(a.map((c) => c.id), b.map((c) => c.id));
    assert.equal(a[0].slot, 0);
    assert.equal(a[1].slot, 1);
    assert.equal(a[2].slot, 2);
  });

  it('awards XP, unlocks achievements, completes daily challenges, and unlocks new themes', () => {
    const records = createEmptyRecords();
    const initial = createInitialProgression('2026-12-18');
    const daily0 = getDailyChallengesForDate('2026-12-18')[0];

    records[daily0.gameId].plays = 1;
    records[daily0.gameId].wins = 1;
    records[daily0.gameId].bestScore = 2000;

    const result = evaluateProgressionRun(
      initial,
      records,
      { gameId: daily0.gameId, score: 2000, won: true },
      '2026-12-18'
    );

    assert.ok(result.xpGained >= 200);
    assert.ok(result.newlyCompletedChallenges.some((c) => c.id === daily0.id));
    assert.ok(result.newlyUnlockedAchievements.some((a) => a.id === 'first-run'));
    assert.ok(result.newlyUnlockedAchievements.some((a) => a.id === 'first-win'));
    assert.ok(result.newlyUnlockedAchievements.some((a) => a.id === 'daily-finisher'));
    assert.ok(getUnlockedThemes(result.nextState.xp).length >= 2);
    assert.ok(result.newlyUnlockedThemes.some((t) => t.id === ARCADE_THEMES[1].id));
  });

  it('resets daily completion when calendar date rolls over while preserving XP and achievements', () => {
    const records = createEmptyRecords();
    const initial = createInitialProgression('2026-12-18');
    const daily0 = getDailyChallengesForDate('2026-12-18')[0];
    records[daily0.gameId].plays = 1;
    records[daily0.gameId].bestScore = 1500;

    const day1 = evaluateProgressionRun(
      initial,
      records,
      { gameId: daily0.gameId, score: 1500, won: true },
      '2026-12-18'
    );

    const nextDay = evaluateProgressionRun(
      day1.nextState,
      records,
      { gameId: 'four-line', score: 100, won: false },
      '2026-12-19'
    );

    assert.equal(nextDay.nextState.dailyDateKey, '2026-12-19');
    assert.ok(nextDay.nextState.unlockedAchievementIds.includes('first-run'));
    assert.ok(nextDay.nextState.xp > day1.nextState.xp);
  });
});
