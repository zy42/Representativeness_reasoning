export type Action = 'cooperate' | 'defect';
export type Strategy = 'all_c' | 'all_d' | 'tit_for_tat' | 'grim_trigger';

export interface Avatar {
  id: string;
  name: string;
  strategy: Strategy;
  errorRate: number;
  color: string;
  accent: string;
  headShape: 'round' | 'square' | 'hex';
  eyeStyle: 'dots' | 'visor' | 'rings' | 'bars';
  emblem: string;
}

export interface DyadicHistory {
  encounters: number;
  lastParticipantAction: Action | null;
  participantEverDefected: boolean;
  avatarCooperations: number;
}

export interface AvatarDecision {
  action: Action;
  intendedAction: Action;
  cooperationProbability: number;
  randomDraw: number;
}

export const STRATEGY_LABELS: Record<Strategy, string> = {
  all_c: 'Noisy Always Cooperate',
  all_d: 'Noisy Always Defect',
  tit_for_tat: 'Noisy Tit-for-Tat',
  grim_trigger: 'Noisy Grim Trigger',
};

const NAMES = [
  'Ari',
  'Bea',
  'Cato',
  'Dara',
  'Emi',
  'Finn',
  'Gia',
  'Hugo',
  'Iris',
  'Juno',
  'Kian',
  'Lena',
  'Miro',
  'Nia',
  'Orin',
  'Pia',
] as const;
const COLORS = [
  '#4866d8',
  '#d35d6e',
  '#2b9a8b',
  '#9a68c7',
  '#d47a35',
  '#457f9f',
  '#7f9c45',
  '#c55293',
] as const;
const ACCENTS = ['#f3c969', '#91d7e3', '#f0a6ca', '#b9e07c'] as const;
const EMBLEMS = ['●', '◆', '▲', '✦'] as const;
const ERROR_RATES = [0.08, 0.14, 0.2, 0.26] as const;

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex] as T, result[index] as T];
  }
  return result;
}

export function createAvatars(random: () => number = Math.random): Avatar[] {
  const strategies = shuffle<Strategy>(
    ['all_c', 'all_d', 'tit_for_tat', 'grim_trigger'].flatMap((strategy) =>
      Array.from({ length: 4 }, () => strategy as Strategy),
    ),
    random,
  );
  const errorPools: Record<Strategy, number[]> = {
    all_c: shuffle(ERROR_RATES, random),
    all_d: shuffle(ERROR_RATES, random),
    tit_for_tat: shuffle(ERROR_RATES, random),
    grim_trigger: shuffle(ERROR_RATES, random),
  };

  return NAMES.map((name, index) => {
    const strategy = strategies[index] as Strategy;
    const errorRate = errorPools[strategy].pop() as number;
    return {
      id: `avatar-${String(index + 1).padStart(2, '0')}`,
      name,
      strategy,
      errorRate,
      color: COLORS[index % COLORS.length] as string,
      accent: ACCENTS[Math.floor(index / 4) % ACCENTS.length] as string,
      headShape: (['round', 'square', 'hex'] as const)[index % 3] as Avatar['headShape'],
      eyeStyle: (['dots', 'visor', 'rings', 'bars'] as const)[index % 4] as Avatar['eyeStyle'],
      emblem: EMBLEMS[(index * 3) % EMBLEMS.length] as string,
    };
  });
}

export function initialHistory(): DyadicHistory {
  return {
    encounters: 0,
    lastParticipantAction: null,
    participantEverDefected: false,
    avatarCooperations: 0,
  };
}

export function intendedAction(strategy: Strategy, history: DyadicHistory): Action {
  switch (strategy) {
    case 'all_c':
      return 'cooperate';
    case 'all_d':
      return 'defect';
    case 'tit_for_tat':
      return history.lastParticipantAction ?? 'cooperate';
    case 'grim_trigger':
      return history.participantEverDefected ? 'defect' : 'cooperate';
  }
}

export function sampleAvatarAction(
  avatar: Avatar,
  history: DyadicHistory,
  random: () => number = Math.random,
): AvatarDecision {
  const intention = intendedAction(avatar.strategy, history);
  const cooperationProbability =
    intention === 'cooperate' ? 1 - avatar.errorRate : avatar.errorRate;
  const randomDraw = random();
  return {
    action: randomDraw < cooperationProbability ? 'cooperate' : 'defect',
    intendedAction: intention,
    cooperationProbability,
    randomDraw,
  };
}

export function updateHistory(
  history: DyadicHistory,
  participantAction: Action,
  avatarAction: Action,
): DyadicHistory {
  return {
    encounters: history.encounters + 1,
    lastParticipantAction: participantAction,
    participantEverDefected: history.participantEverDefected || participantAction === 'defect',
    avatarCooperations: history.avatarCooperations + Number(avatarAction === 'cooperate'),
  };
}

export function payoff(participantAction: Action, avatarAction: Action) {
  if (participantAction === 'cooperate' && avatarAction === 'cooperate') {
    return { participant: 3, avatar: 3, outcome: 'mutual_cooperation' } as const;
  }
  if (participantAction === 'cooperate' && avatarAction === 'defect') {
    return { participant: 0, avatar: 5, outcome: 'participant_exploited' } as const;
  }
  if (participantAction === 'defect' && avatarAction === 'cooperate') {
    return { participant: 5, avatar: 0, outcome: 'avatar_exploited' } as const;
  }
  return { participant: 1, avatar: 1, outcome: 'mutual_defection' } as const;
}

export function createPairSchedule(
  avatars: readonly Avatar[],
  trialCount: number,
  random: () => number = Math.random,
): Array<readonly [Avatar, Avatar]> {
  if (avatars.length < 2 || !Number.isInteger(trialCount) || trialCount < 1) {
    throw new RangeError('At least two avatars and a positive integer trial count are required');
  }
  const schedule: Array<readonly [Avatar, Avatar]> = [];
  while (schedule.length < trialCount) {
    const block = shuffle(avatars, random);
    for (let index = 0; index < block.length - 1 && schedule.length < trialCount; index += 2) {
      schedule.push([block[index] as Avatar, block[index + 1] as Avatar]);
    }
  }
  return schedule;
}
