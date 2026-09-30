import { describe, expect, it } from 'vitest';
import {
  createAvatars,
  initialHistory,
  intendedAction,
  payoff,
  sampleAvatarAction,
  TwoTrialDelayScheduler,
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
  it('creates 8 identities with two avatars in each strategy family', () => {
    const avatars = createAvatars(() => 0.5);
    expect(avatars).toHaveLength(8);
    for (const strategy of ['all_c', 'all_d', 'tit_for_tat', 'grim_trigger']) {
      expect(avatars.filter((avatar) => avatar.strategy === strategy)).toHaveLength(2);
    }
    expect(new Set(avatars.map(({ id }) => id)).size).toBe(8);
  });

  it('returns the unchosen avatar after exactly two complete filler trials', () => {
    const avatars = createAvatars(() => 0.5);
    const scheduler = new TwoTrialDelayScheduler(avatars, () => 0.25);
    const source = scheduler.nextPair(1);
    const target = source.right;
    scheduler.resolve(source, target);

    const fillerOne = scheduler.nextPair(2);
    scheduler.resolve(fillerOne, fillerOne.right);
    const fillerTwo = scheduler.nextPair(3);
    scheduler.resolve(fillerTwo, fillerTwo.right);
    const probe = scheduler.nextPair(4);

    expect(source.role).toBe('source');
    expect(fillerOne.role).toBe('filler');
    expect(fillerTwo.role).toBe('filler');
    expect(probe.role).toBe('probe');
    expect(probe.sourceRound).toBe(1);
    expect(probe.interveningTrials).toBe(2);
    expect([probe.left.id, probe.right.id]).toContain(target.id);

    const sourceIds = new Set([source.left.id, source.right.id]);
    for (const filler of [fillerOne, fillerTwo]) {
      expect(sourceIds.has(filler.left.id)).toBe(false);
      expect(sourceIds.has(filler.right.id)).toBe(false);
    }
    expect(
      new Set([fillerOne.left.id, fillerOne.right.id, fillerTwo.left.id, fillerTwo.right.id]).size,
    ).toBe(4);
  });

  it('uses each probe as the source of the next delayed probe', () => {
    const avatars = createAvatars(() => 0.5);
    const scheduler = new TwoTrialDelayScheduler(avatars, () => 0.75);
    const source = scheduler.nextPair(1);
    scheduler.resolve(source, source.left);
    for (const round of [2, 3]) {
      const filler = scheduler.nextPair(round);
      scheduler.resolve(filler, filler.left);
    }
    const firstProbe = scheduler.nextPair(4);
    const nextTarget = firstProbe.left;
    scheduler.resolve(firstProbe, nextTarget);
    for (const round of [5, 6]) {
      const filler = scheduler.nextPair(round);
      scheduler.resolve(filler, filler.right);
    }
    const secondProbe = scheduler.nextPair(7);

    expect(secondProbe.role).toBe('probe');
    expect(secondProbe.sourceRound).toBe(4);
    expect(secondProbe.interveningTrials).toBe(2);
    expect([secondProbe.left.id, secondProbe.right.id]).toContain(nextTarget.id);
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
