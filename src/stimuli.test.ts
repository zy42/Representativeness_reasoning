import { describe, expect, it } from 'vitest';
import {
  createAvatars,
  createPairSchedule,
  initialHistory,
  intendedAction,
  payoff,
  sampleAvatarAction,
  updateHistory,
} from './stimuli';

describe('four noisy strategies', () => {
  it('implements AllC, AllD, TFT, and Grim from separate dyadic history', () => {
    const fresh = initialHistory();
    const afterCooperation = updateHistory(fresh, 'cooperate', 'defect');
    const afterDefection = updateHistory(afterCooperation, 'defect', 'cooperate');
    expect(intendedAction('all_c', afterDefection)).toBe('cooperate');
    expect(intendedAction('all_d', fresh)).toBe('defect');
    expect(intendedAction('tit_for_tat', fresh)).toBe('cooperate');
    expect(intendedAction('tit_for_tat', afterDefection)).toBe('defect');
    expect(intendedAction('grim_trigger', afterCooperation)).toBe('cooperate');
    expect(intendedAction('grim_trigger', afterDefection)).toBe('defect');
  });

  it('turns intention into an avatar-specific noisy probability', () => {
    const avatar = createAvatars(() => 0.5).find(({ strategy }) => strategy === 'all_c');
    expect(avatar).toBeDefined();
    const decision = sampleAvatarAction(avatar!, initialHistory(), () => 0.99);
    expect(decision.intendedAction).toBe('cooperate');
    expect(decision.cooperationProbability).toBeCloseTo(1 - avatar!.errorRate);
    expect(decision.action).toBe('defect');
  });
});

describe('avatar set and schedule', () => {
  it('creates 16 identities with four avatars in each strategy family', () => {
    const avatars = createAvatars(() => 0.5);
    expect(avatars).toHaveLength(16);
    for (const strategy of ['all_c', 'all_d', 'tit_for_tat', 'grim_trigger']) {
      expect(avatars.filter((avatar) => avatar.strategy === strategy)).toHaveLength(4);
    }
    expect(new Set(avatars.map(({ id }) => id)).size).toBe(16);
  });

  it('uses each avatar once per complete eight-pair scheduling block', () => {
    const avatars = createAvatars(() => 0.5);
    const schedule = createPairSchedule(avatars, 8, () => 0.5);
    expect(schedule).toHaveLength(8);
    expect(new Set(schedule.flat().map(({ id }) => id)).size).toBe(16);
  });
});

describe('Prisoner’s Dilemma payoffs', () => {
  it('uses the standard 5/3/1/0 ordering', () => {
    expect(payoff('cooperate', 'cooperate').participant).toBe(3);
    expect(payoff('cooperate', 'defect').participant).toBe(0);
    expect(payoff('defect', 'cooperate').participant).toBe(5);
    expect(payoff('defect', 'defect').participant).toBe(1);
  });
});
