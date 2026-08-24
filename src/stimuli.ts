export const COLORS = {
  red: '#c62828',
  blue: '#1565c0',
} as const;

export type ColorName = keyof typeof COLORS;

export interface StroopStimulus {
  word: ColorName;
  ink: ColorName;
  correctKey: 'f' | 'j';
  congruency: 'congruent' | 'incongruent';
}

const keyForInk = (ink: ColorName): StroopStimulus['correctKey'] => (ink === 'red' ? 'f' : 'j');

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex] as T, result[index] as T];
  }

  return result;
}

export function createBalancedTrials(repetitions = 2, random: () => number = Math.random) {
  if (!Number.isInteger(repetitions) || repetitions < 1) {
    throw new RangeError('repetitions must be a positive integer');
  }

  const conditions: StroopStimulus[] = [
    { word: 'red', ink: 'red', correctKey: keyForInk('red'), congruency: 'congruent' },
    { word: 'blue', ink: 'blue', correctKey: keyForInk('blue'), congruency: 'congruent' },
    { word: 'red', ink: 'blue', correctKey: keyForInk('blue'), congruency: 'incongruent' },
    { word: 'blue', ink: 'red', correctKey: keyForInk('red'), congruency: 'incongruent' },
  ];

  return shuffle(
    Array.from({ length: repetitions }, () => conditions)
      .flat()
      .map((trial) => ({ ...trial })),
    random,
  );
}

export function scoreResponse(response: string | null, correctKey: string): boolean {
  return response?.toLowerCase() === correctKey.toLowerCase();
}
