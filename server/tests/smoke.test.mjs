import assert from 'node:assert/strict';
import { calculateAttemptScore, sortLeaderboardRows, sortTitlesChronologically } from '../src/utils/gameLogic.js';
import { MCU_SEED_TITLES } from '../src/data/mcuCatalog.js';

// 1. Verify MCU catalog dates are valid YYYY-MM-DD and sort accurately even in same years
const sorted = sortTitlesChronologically(MCU_SEED_TITLES);
assert.equal(sorted[0].title, 'Iron Man');
assert.equal(sorted[1].title, 'The Incredible Hulk');
assert.equal(sorted[2].title, 'Iron Man 2');

const ironManIdx = sorted.findIndex((t) => t.id === 'iron-man-2008');
const hulkIdx = sorted.findIndex((t) => t.id === 'incredible-hulk-2008');
assert.ok(ironManIdx < hulkIdx, 'Iron Man (May 2008) must precede Incredible Hulk (June 2008)');

// 2. Verify scoring rules: perfect + speed bonus + tiebreaker
const sample = sorted.slice(0, 6); // includes Incredible Hulk (is_tiebreaker: true)
const perfect = calculateAttemptScore({
  selectedTitles: sample,
  submittedOrderIds: sample.map((t) => t.id),
  completionSeconds: 120,
  speedBonusEnabled: true,
  speedBonusThresholdSeconds: 180
});
assert.equal(perfect.correctCount, 6);
assert.equal(perfect.basePoints, 60);
assert.equal(perfect.fullBonus, 30);
assert.equal(perfect.speedBonus, 15);
assert.equal(perfect.tiebreakerPoints, 10);
assert.equal(perfect.score, 115);
assert.equal(perfect.accuracy, 100);

// 3. Verify partial score gets no full or speed bonus
const swapped = [...sample];
[swapped[0], swapped[1]] = [swapped[1], swapped[0]];
const partial = calculateAttemptScore({
  selectedTitles: sample,
  submittedOrderIds: swapped.map((t) => t.id),
  completionSeconds: 90,
  speedBonusEnabled: true,
  speedBonusThresholdSeconds: 180
});
assert.equal(partial.correctCount, 4);
assert.equal(partial.basePoints, 40);
assert.equal(partial.fullBonus, 0);
assert.equal(partial.speedBonus, 0);
assert.equal(partial.tiebreakerPoints, 0);
assert.equal(partial.score, 40);

// 4. Verify leaderboard tie-breaker sorting
const ranked = sortLeaderboardRows([
  { id: 'slow', score: 80, correct_count: 8, completion_seconds: 210, submitted_at: '2026-01-01T10:00:00Z' },
  { id: 'fast', score: 80, correct_count: 8, completion_seconds: 150, submitted_at: '2026-01-01T10:05:00Z' },
  { id: 'more-correct', score: 80, correct_count: 9, completion_seconds: 300, submitted_at: '2026-01-01T10:10:00Z' },
  { id: 'top', score: 105, correct_count: 6, completion_seconds: 120, submitted_at: '2026-01-01T10:02:00Z' }
]);
assert.deepEqual(
  ranked.map((r) => r.id),
  ['top', 'more-correct', 'fast', 'slow']
);

console.log('All gameLogic & scoring unit assertions passed!');
