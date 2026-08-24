import { describe, expect, it } from 'vitest';

import { createBalancedTrials, scoreResponse, shuffle } from './stimuli';

describe('createBalancedTrials', () => {
  it('creates equal congruent and incongruent conditions', () => {
    const trials = createBalancedTrials(3, () => 0.5);

    expect(trials).toHaveLength(12);
    expect(trials.filter(({ congruency }) => congruency === 'congruent')).toHaveLength(6);
    expect(trials.filter(({ congruency }) => congruency === 'incongruent')).toHaveLength(6);
    expect(trials.filter(({ correctKey }) => correctKey === 'f')).toHaveLength(6);
    expect(trials.filter(({ correctKey }) => correctKey === 'j')).toHaveLength(6);
  });

  it('rejects invalid repetition counts', () => {
    expect(() => createBalancedTrials(0)).toThrow(RangeError);
    expect(() => createBalancedTrials(1.5)).toThrow(RangeError);
  });
});

describe('shuffle', () => {
  it('does not mutate its input', () => {
    const input = [1, 2, 3];
    const output = shuffle(input, () => 0);

    expect(input).toEqual([1, 2, 3]);
    expect(output).toEqual([2, 3, 1]);
  });
});

describe('scoreResponse', () => {
  it('scores responses case-insensitively and rejects missing responses', () => {
    expect(scoreResponse('F', 'f')).toBe(true);
    expect(scoreResponse('j', 'f')).toBe(false);
    expect(scoreResponse(null, 'f')).toBe(false);
  });
});
