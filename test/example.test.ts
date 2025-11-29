import { strict as assert } from 'assert';
import {
  calculateReward,
  TOTAL_REWARD,
  DESTRIBUTION_INTERVAL_SEC,
} from '../src/index';

describe('calculateReward', () => {
  it('distributes all rewards to a single user over the full interval', () => {
    const events: [string, number, number][] = [['A', 0, 1]];

    const result = calculateReward(events);

    assert.deepEqual(Object.keys(result), ['A']);
    assert.strictEqual(result['A'], TOTAL_REWARD);
  });

  it('handles multiple users with changing shares (normal case)', () => {
    const events: [string, number, number][] = [
      ['A', 0, 2],
      ['B', 2, 1],
      ['A', 10, -1],
    ];

    const result = calculateReward(events);

    // Both users should exist
    assert.ok(result['A'] !== undefined);
    assert.ok(result['B'] !== undefined);

    const total = Object.values(result).reduce((sum, v) => sum + v, 0);

    // Total reward should match constant
    assert.strictEqual(total, TOTAL_REWARD);
    // User A was active longer and with higher share, should receive more than B
    assert.ok(result['A'] > result['B']);
  });

  it('returns an empty object when there are no events', () => {
    const result = calculateReward([]);
    assert.deepEqual(result, {});
  });

  it('ignores events that occur after the distribution interval', () => {
    const lateTs = DESTRIBUTION_INTERVAL_SEC + 100;
    const events: [string, number, number][] = [['A', lateTs, 10]];

    const result = calculateReward(events);

    // Event should never be applied because its timestamp is outside the window
    assert.deepEqual(result, {});
  });

  it('never allocates more than TOTAL_REWARD and sums exactly to TOTAL_REWARD', () => {
    const events: [string, number, number][] = [
      ['A', 0, 5],
      ['B', 0, 3],
      ['C', 0, 2],
      ['B', Math.floor(DESTRIBUTION_INTERVAL_SEC / 2), 5],
      ['C', DESTRIBUTION_INTERVAL_SEC - 1, 100],
    ];

    const result = calculateReward(events);

    const values = Object.values(result);
    const sum = values.reduce((s, v) => s + v, 0);

    // All rewards must be finite and non-negative
    values.forEach((v) => {
      assert.ok(Number.isFinite(v));
      assert.ok(v >= 0);
    });

    // The implementation adjusts the last user so that the total is exactly TOTAL_REWARD
    assert.strictEqual(sum, TOTAL_REWARD);
  });

  it('throws an error when timestamp cannot be converted to number', () => {
    const events: any[] = [['A', 'not-a-number', 1]];

    assert.throws(
      () => calculateReward(events as any),
      /Event format error: cannot convert timestamp/
    );
  });

  it('throws an error when share cannot be converted to number', () => {
    const events: any[] = [['A', 0, 'invalid-share']];

    assert.throws(
      () => calculateReward(events as any),
      /Event format error: cannot convert timestamp/
    );
  });
});
