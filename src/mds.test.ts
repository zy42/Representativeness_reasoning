import { describe, expect, it } from 'vitest';

import { allPairs, classicalMds } from './mds';

describe('allPairs', () => {
  it('creates every unique unordered pair', () => {
    expect(allPairs(['a', 'b', 'c'])).toEqual([
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ]);
  });
});

describe('classicalMds', () => {
  it('places highly similar items closer together than dissimilar items', () => {
    const points = classicalMds(
      ['a', 'b', 'c'],
      [
        { leftId: 'a', rightId: 'b', rating: 7 },
        { leftId: 'a', rightId: 'c', rating: 1 },
        { leftId: 'b', rightId: 'c', rating: 1 },
      ],
    );
    const point = (id: string) => points.find((candidate) => candidate.id === id)!;
    const distance = (left: string, right: string) =>
      Math.hypot(point(left).x - point(right).x, point(left).y - point(right).y);

    expect(distance('a', 'b')).toBeLessThan(distance('a', 'c'));
    expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
  });
});
