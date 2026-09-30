import htmlButtonResponse from '@jspsych/plugin-html-button-response';
import htmlKeyboardResponse from '@jspsych/plugin-html-keyboard-response';
import instructions from '@jspsych/plugin-instructions';
import { initJsPsych, type DataCollection, type JsPsych } from 'jspsych';
import { allPairs, classicalMds, type SimilarityObservation } from './mds';
import {
  STRATEGY_LABELS,
  TwoTrialDelayScheduler,
  createAvatars,
  initialHistory,
  payoff,
  sampleAvatarAction,
  shuffle,
  updateHistory,
  type Action,
  type Avatar,
  type AvatarDecision,
  type DyadicHistory,
  type ScheduledAvatarPair,
} from './stimuli';

const EXPERIMENT_VERSION = '0.4.0';
const SCHEMA_VERSION = '4';
const DEFAULT_TRIALS = 64;
type Timeline = Extract<Parameters<JsPsych['run']>[0], unknown[]>;

interface ScheduledPair extends ScheduledAvatarPair {
  chosen?: Avatar;
  unchosen?: Avatar;
}

function renderExperimenterPanel(enabled: boolean, pairs: readonly ScheduledPair[]): string {
  if (!enabled) return '';
  const resolved = pairs.filter(
    (pair): pair is ScheduledPair & { chosen: Avatar; unchosen: Avatar } =>
      pair.chosen !== undefined && pair.unchosen !== undefined,
  );
  const chosen = resolved
    .map(({ round, chosen: avatar }) => `<li>R${round}: ${escapeHtml(avatar.name)}</li>`)
    .join('');
  const unchosen = resolved
    .map(({ round, unchosen: avatar }) => `<li>R${round}: ${escapeHtml(avatar.name)}</li>`)
    .join('');
  const current = pairs.at(-1);
  const currentText =
    current && current.chosen === undefined
      ? `Current pair (${current.role}): ${escapeHtml(current.left.name)} + ${escapeHtml(current.right.name)}`
      : 'Current pair resolved';
  return `<aside class="experimenter-panel">
    <strong>Experimenter view</strong><span>${currentText}</span>
    <div><section><b>Chosen (${resolved.length})</b><ol>${chosen || '<li>—</li>'}</ol></section>
    <section><b>Unchosen (${resolved.length})</b><ol>${unchosen || '<li>—</li>'}</ol></section></div>
  </aside>`;
}

function renderMdsPlot(
  avatars: readonly Avatar[],
  ratings: readonly SimilarityObservation[],
  pairs: readonly ScheduledPair[],
): string {
  const points = classicalMds(
    avatars.map(({ id }) => id),
    ratings,
  );
  const counts = new Map(avatars.map(({ id }) => [id, { chosen: 0, unchosen: 0 }] as const));
  for (const pair of pairs) {
    if (pair.chosen) (counts.get(pair.chosen.id) as { chosen: number }).chosen += 1;
    if (pair.unchosen) (counts.get(pair.unchosen.id) as { unchosen: number }).unchosen += 1;
  }

  const xValues = points.map(({ x }) => x);
  const yValues = points.map(({ y }) => y);
  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues);
  const yMin = Math.min(...yValues);
  const yMax = Math.max(...yValues);
  const scale = (value: number, min: number, max: number, start: number, end: number) =>
    start + ((value - min) / (max - min || 1)) * (end - start);

  const marks = points
    .map((point) => {
      const avatar = avatars.find(({ id }) => id === point.id) as Avatar;
      const tally = counts.get(point.id) as { chosen: number; unchosen: number };
      const total = tally.chosen + tally.unchosen;
      const chosenRate = total === 0 ? 0.5 : tally.chosen / total;
      const tendency =
        chosenRate > 0.5 ? 'chosen-leaning' : chosenRate < 0.5 ? 'unchosen-leaning' : 'balanced';
      const x = scale(point.x, xMin, xMax, 72, 568);
      const y = scale(point.y, yMin, yMax, 330, 55);
      return `<g class="mds-avatar ${tendency}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
        <circle r="18"></circle>
        <text class="mds-name" y="-25" text-anchor="middle">${escapeHtml(avatar.name)}</text>
        <text class="mds-count" y="4" text-anchor="middle">${tally.chosen}/${tally.unchosen}</text>
      </g>`;
    })
    .join('');

  return `<section class="mds-section"><h2>Similarity map</h2>
    <p>Two-dimensional classical MDS of your 28 pairwise ratings. Labels inside points show chosen/unchosen counts.</p>
    <svg class="mds-plot" viewBox="0 0 640 405" role="img" aria-label="MDS similarity map of the eight avatars">
      <rect x="52" y="32" width="536" height="322" class="mds-frame"></rect>
      <line x1="52" y1="193" x2="588" y2="193" class="mds-axis"></line>
      <line x1="320" y1="32" x2="320" y2="354" class="mds-axis"></line>
      ${marks}
      <text x="320" y="389" text-anchor="middle" class="mds-axis-label">MDS dimension 1</text>
      <text x="15" y="193" text-anchor="middle" transform="rotate(-90 15 193)" class="mds-axis-label">MDS dimension 2</text>
    </svg>
    <div class="mds-legend"><span class="chosen-leaning">Chosen more often</span><span class="balanced">Balanced</span><span class="unchosen-leaning">Unchosen more often</span></div>
  </section>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    };
    return entities[character] as string;
  });
}

function avatarSvg(avatar: Avatar): string {
  const shape =
    avatar.headShape === 'round'
      ? '<rect x="17" y="10" width="86" height="76" rx="38" />'
      : avatar.headShape === 'square'
        ? '<rect x="17" y="10" width="86" height="76" rx="13" />'
        : '<path d="M36 10h48l19 19v38L84 86H36L17 67V29z" />';
  const eyes =
    avatar.eyeStyle === 'visor'
      ? '<rect class="avatar-eyes" x="35" y="34" width="50" height="13" rx="6" />'
      : avatar.eyeStyle === 'rings'
        ? '<circle class="avatar-eye-ring" cx="44" cy="40" r="8"/><circle class="avatar-eye-ring" cx="76" cy="40" r="8"/>'
        : avatar.eyeStyle === 'bars'
          ? '<rect class="avatar-eyes" x="38" y="32" width="10" height="20" rx="4"/><rect class="avatar-eyes" x="72" y="32" width="10" height="20" rx="4"/>'
          : '<circle class="avatar-eyes" cx="43" cy="40" r="6"/><circle class="avatar-eyes" cx="77" cy="40" r="6"/>';
  return `<svg class="avatar-svg" viewBox="0 0 120 130" role="img" aria-label="Avatar ${escapeHtml(avatar.name)}">
    <g class="avatar-head" fill="${avatar.color}">${shape}</g>
    ${eyes}
    <path class="avatar-mouth" d="M44 63 Q60 72 76 63" />
    <path fill="${avatar.accent}" d="M25 91h70l10 39H15z" />
    <text x="60" y="119" text-anchor="middle" class="avatar-emblem">${avatar.emblem}</text>
  </svg>`;
}

function avatarCard(avatar: Avatar, label = 'Potential partner'): string {
  return `<span class="avatar-card" data-avatar="${avatar.id}">
    <span class="avatar-kicker">${label}</span>
    ${avatarSvg(avatar)}
    <strong>${escapeHtml(avatar.name)}</strong>
  </span>`;
}

const actionLabel = (action: Action): string => (action === 'cooperate' ? 'Cooperate' : 'Defect');

function readTrialCount(): number {
  const requested = Number(new URLSearchParams(window.location.search).get('trials'));
  return Number.isInteger(requested) && requested >= 1 && requested <= 128
    ? requested
    : DEFAULT_TRIALS;
}

function downloadData(jsPsych: JsPsych, participantId: string): void {
  const safeParticipantId = participantId.replace(/[^a-zA-Z0-9_-]/g, '_');
  jsPsych.data.get().localSave('csv', `cooperation-${safeParticipantId}.csv`);
}

function summarizeTaskData(data: DataCollection) {
  const values = data.filter({ trial_kind: 'outcome' }).values() as Array<{
    participant_action: Action;
    avatar_action: Action;
    participant_points: number;
  }>;
  const count = values.length;
  return {
    participantCooperation: count
      ? values.filter(({ participant_action }) => participant_action === 'cooperate').length / count
      : 0,
    avatarCooperation: count
      ? values.filter(({ avatar_action }) => avatar_action === 'cooperate').length / count
      : 0,
    points: values.reduce((sum, row) => sum + row.participant_points, 0),
  };
}

export async function runExperiment(): Promise<void> {
  const query = new URLSearchParams(window.location.search);
  const participantId = query.get('participant') ?? crypto.randomUUID();
  const experimenterMode = query.get('experimenter') === '1';
  const trialCount = readTrialCount();
  const avatars = createAvatars();
  const similarityRatings: SimilarityObservation[] = [];
  const histories = new Map<string, DyadicHistory>(
    avatars.map((avatar) => [avatar.id, initialHistory()]),
  );
  const scheduledPairs: ScheduledPair[] = [];
  const scheduler = new TwoTrialDelayScheduler(avatars);

  const jsPsych = initJsPsych({
    show_progress_bar: true,
    auto_update_progress_bar: true,
    on_finish: () => {
      downloadData(jsPsych, participantId);
      document.body.innerHTML =
        '<main class="final-screen"><h1>Thank you</h1><p>Your data file has been downloaded.</p></main>';
    },
  });

  jsPsych.data.addProperties({
    participant_id: participantId,
    experiment_version: EXPERIMENT_VERSION,
    schema_version: SCHEMA_VERSION,
    user_agent: navigator.userAgent,
    planned_trials: trialCount,
    experimenter_mode: experimenterMode,
  });

  const welcome = {
    type: instructions,
    pages: [
      `<div class="intro"><p class="eyebrow">Decision study</p><h1>Meet your partners</h1>
       <p>You will make repeated decisions with a community of 8 independent avatars.</p>
       <p>Your goal is to earn as many points as possible.</p></div>`,
      `<div class="instructions familiarization"><h2>Your eight partners</h2>
        <p>Take a moment to learn their names and appearances. Every avatar may return across multiple rounds.</p>
        <div class="familiarization-grid">${avatars.map((avatar) => avatarCard(avatar, 'Avatar')).join('')}</div>
      </div>`,
      `<div class="instructions"><h2>Each round</h2><ol>
        <li>View two possible partners and commit to <strong>Cooperate</strong> or <strong>Defect</strong>.</li>
        <li>Choose which avatar will be your partner.</li>
        <li>See only the selected partner’s action and both payoffs.</li>
       </ol><p>Partners decide from their own history with you. The unchosen partner does not act and does not update.</p></div>`,
      `<div class="instructions"><h2>Payoffs</h2><div class="payoff-grid">
        <span></span><strong>Partner C</strong><strong>Partner D</strong>
        <strong>You C</strong><span>3 / 3</span><span>0 / 5</span>
        <strong>You D</strong><span>5 / 0</span><span>1 / 1</span>
       </div><p>Each cell shows <strong>your points / partner points</strong>.</p>
       <p>Partners are probabilistic: even a cooperative partner may occasionally defect.</p></div>`,
    ],
    show_clickable_nav: true,
    allow_backward: true,
    button_label_next: 'Continue',
    button_label_previous: 'Back',
    data: { trial_kind: 'instructions' },
  };

  const timeline: Timeline = [welcome];

  Array.from({ length: trialCount }, (_, trialIndex) => {
    let participantAction: Action = 'cooperate';
    let leftAvatar: Avatar;
    let rightAvatar: Avatar;
    let selectedAvatar: Avatar;
    let unchosenAvatar: Avatar;
    let scheduledPair: ScheduledPair | null = null;
    let decision: AvatarDecision | null = null;

    const ensurePair = (): readonly [Avatar, Avatar] => {
      if (leftAvatar && rightAvatar) {
        return [leftAvatar, rightAvatar];
      }
      scheduledPair = scheduler.nextPair(trialIndex + 1);
      leftAvatar = scheduledPair.left;
      rightAvatar = scheduledPair.right;
      scheduledPairs.push(scheduledPair);
      return [leftAvatar, rightAvatar];
    };

    timeline.push({
      type: htmlButtonResponse,
      stimulus: () => {
        const [left, right] = ensurePair();
        return `<div class="decision action-with-partner">
          <p class="round-label">Round ${trialIndex + 1} of ${trialCount}</p>
          <div class="decision-pair">
            <span class="partner-state">${avatarCard(left)}</span>
            <span class="partner-state">${avatarCard(right)}</span>
          </div>
          <h2>Choose your move</h2>
          <p>Both avatars have already set their policies for this round.</p>
        </div>${renderExperimenterPanel(experimenterMode, scheduledPairs)}`;
      },
      choices: ['Cooperate', 'Defect'],
      button_html: (choice: string) =>
        `<button class="choice-button choice-${choice.toLowerCase()}">${choice}</button>`,
      data: { trial_kind: 'participant_action', round: trialIndex + 1 },
      on_finish: (data: { response: number; participant_action?: Action }) => {
        participantAction = data.response === 0 ? 'cooperate' : 'defect';
        data.participant_action = participantAction;
      },
    });

    timeline.push({
      type: htmlButtonResponse,
      stimulus:
        () => `<div class="decision"><p class="round-label">You chose to <strong>${actionLabel(participantAction)}</strong></p>
        <h2>Choose your partner</h2><p>Only the selected partner’s move will be revealed.</p></div>
        ${renderExperimenterPanel(experimenterMode, scheduledPairs)}`,
      choices: () => {
        const [left, right] = ensurePair();
        return [avatarCard(left), avatarCard(right)];
      },
      button_html: (choice: string) => `<button class="avatar-button">${choice}</button>`,
      data: {
        trial_kind: 'partner_choice',
        round: trialIndex + 1,
      },
      on_finish: (data: { response: number } & Record<string, unknown>) => {
        const [left, right] = ensurePair();
        const pairRecord = scheduledPair as ScheduledPair;
        selectedAvatar = data.response === 0 ? left : right;
        unchosenAvatar = data.response === 0 ? right : left;
        pairRecord.chosen = selectedAvatar;
        pairRecord.unchosen = unchosenAvatar;
        const returningAvatar = pairRecord.returningUnchosen;
        const comparisonAvatar = returningAvatar
          ? selectedAvatar.id === returningAvatar.id
            ? unchosenAvatar
            : selectedAvatar
          : null;
        scheduler.resolve(pairRecord, unchosenAvatar);
        data.participant_action = participantAction;
        data.left_avatar_id = left.id;
        data.right_avatar_id = right.id;
        data.chosen_avatar_id = selectedAvatar.id;
        data.unchosen_avatar_id = unchosenAvatar.id;
        data.critical_transition = returningAvatar !== undefined;
        data.schedule_role = pairRecord.role;
        data.probe_source_round = pairRecord.sourceRound ?? null;
        data.intervening_trial_count = pairRecord.interveningTrials ?? null;
        data.returning_unchosen_avatar_id = returningAvatar?.id ?? null;
        data.comparison_avatar_id = comparisonAvatar?.id ?? null;
        data.selected_returning_unchosen =
          returningAvatar === undefined ? null : selectedAvatar.id === returningAvatar.id;
      },
    });

    timeline.push({
      type: htmlKeyboardResponse,
      choices: 'NO_KEYS',
      trial_duration: 1650,
      post_trial_gap: 250,
      stimulus: () => {
        const history = histories.get(selectedAvatar.id) as DyadicHistory;
        decision = sampleAvatarAction(selectedAvatar, history);
        const earned = payoff(participantAction, decision.action);
        return `<div class="outcome-card">
          <p class="round-label">Round ${trialIndex + 1} outcome</p>
          <div class="outcome-actors">
            <div><div class="you-avatar">YOU</div><strong>You ${actionLabel(participantAction)}</strong><span>+${earned.participant} points</span></div>
            <div>${avatarSvg(selectedAvatar)}<strong>${escapeHtml(selectedAvatar.name)} ${actionLabel(decision.action)}s</strong><span>+${earned.avatar} points</span></div>
          </div>
        </div>${renderExperimenterPanel(experimenterMode, scheduledPairs)}`;
      },
      data: { trial_kind: 'outcome', round: trialIndex + 1 },
      on_finish: (data: Record<string, unknown>) => {
        const currentHistory = histories.get(selectedAvatar.id) as DyadicHistory;
        const currentDecision = decision as AvatarDecision;
        const earned = payoff(participantAction, currentDecision.action);
        histories.set(
          selectedAvatar.id,
          updateHistory(currentHistory, participantAction, currentDecision.action),
        );
        Object.assign(data, {
          participant_action: participantAction,
          avatar_action: currentDecision.action,
          avatar_intended_action: currentDecision.intendedAction,
          cooperation_probability: currentDecision.cooperationProbability,
          random_draw: currentDecision.randomDraw,
          participant_points: earned.participant,
          avatar_points: earned.avatar,
          outcome: earned.outcome,
          chosen_avatar_id: selectedAvatar.id,
          chosen_avatar_name: selectedAvatar.name,
          chosen_avatar_strategy: selectedAvatar.strategy,
          chosen_avatar_strategy_label: STRATEGY_LABELS[selectedAvatar.strategy],
          chosen_avatar_error_rate: selectedAvatar.errorRate,
          chosen_avatar_encounters_before: currentHistory.encounters,
          chosen_avatar_last_participant_action: currentHistory.lastParticipantAction,
          chosen_avatar_grim_triggered_before: currentHistory.participantEverDefected,
          unchosen_avatar_id: unchosenAvatar.id,
          unchosen_avatar_name: unchosenAvatar.name,
          unchosen_avatar_strategy: unchosenAvatar.strategy,
          unchosen_avatar_error_rate: unchosenAvatar.errorRate,
          unchosen_avatar_state_updated: false,
          schedule_role: (scheduledPair as ScheduledPair).role,
          critical_transition: (scheduledPair as ScheduledPair).role === 'probe',
          probe_source_round: (scheduledPair as ScheduledPair).sourceRound ?? null,
          intervening_trial_count: (scheduledPair as ScheduledPair).interveningTrials ?? null,
          returning_unchosen_avatar_id:
            (scheduledPair as ScheduledPair).returningUnchosen?.id ?? null,
        });
      },
    });
  });

  timeline.push({
    type: htmlButtonResponse,
    stimulus: `<div class="instructions"><p class="eyebrow">Final task</p><h2>Judge avatar similarity</h2>
      <p>You will now see every unique pair of avatars. Rate how visually similar they appear from
      <strong>1 (completely different)</strong> to <strong>7 (extremely similar)</strong>.</p>
      <p>Base your judgments on appearance, not on how the avatars behaved.</p></div>`,
    choices: ['Begin 28 ratings'],
    data: { trial_kind: 'similarity_instructions' },
  });

  for (const [leftAvatar, rightAvatar] of shuffle(allPairs(avatars))) {
    timeline.push({
      type: htmlButtonResponse,
      stimulus: `<div class="similarity-trial"><p class="round-label">Visual similarity</p>
        <div class="similarity-pair">
          ${avatarCard(leftAvatar, 'Avatar')}
          ${avatarCard(rightAvatar, 'Avatar')}
        </div>
        <h2>How similar do these avatars look?</h2>
        <div class="similarity-anchors"><span>1 · Completely different</span><span>7 · Extremely similar</span></div>
      </div>`,
      choices: ['1', '2', '3', '4', '5', '6', '7'],
      button_html: (choice: string) =>
        `<button class="similarity-button" aria-label="Similarity ${choice}">${choice}</button>`,
      data: {
        trial_kind: 'similarity',
        left_avatar_id: leftAvatar.id,
        left_avatar_name: leftAvatar.name,
        right_avatar_id: rightAvatar.id,
        right_avatar_name: rightAvatar.name,
      },
      on_finish: (data: { response: number; similarity_rating?: number }) => {
        const rating = data.response + 1;
        data.similarity_rating = rating;
        similarityRatings.push({
          leftId: leftAvatar.id,
          rightId: rightAvatar.id,
          rating,
        });
      },
    });
  }

  timeline.push({
    type: htmlButtonResponse,
    stimulus: () => {
      const summary = summarizeTaskData(jsPsych.data.get());
      const scheduleItems = scheduledPairs
        .map(({ round, left, right, chosen, returningUnchosen, role, sourceRound }) => {
          const returningId = returningUnchosen?.id;
          const leftLabel = `${escapeHtml(left.name)}${left.id === returningId ? '*' : ''}`;
          const rightLabel = `${escapeHtml(right.name)}${right.id === returningId ? '*' : ''}`;
          const roleLabel =
            role === 'probe'
              ? `Delayed probe from R${sourceRound}`
              : role === 'filler'
                ? 'Filler'
                : 'Initial source';
          return `<li><strong>Round ${round}</strong><span>${leftLabel} + ${rightLabel}</span><span>${roleLabel}; chose ${chosen ? escapeHtml(chosen.name) : '—'}</span></li>`;
        })
        .join('');
      const mdsPlot = renderMdsPlot(avatars, similarityRatings, scheduledPairs);
      return `<div class="debrief"><p class="eyebrow">Session complete</p><h1>Your results</h1>
        <div class="stat-row"><div><strong>${summary.points}/${trialCount * 5}</strong><span>Points earned / total possible</span></div>
        <div><strong>${Math.round(summary.participantCooperation * 100)}%</strong><span>Your cooperation</span></div>
        <div><strong>${Math.round(summary.avatarCooperation * 100)}%</strong><span>Partner cooperation</span></div></div>
        <section class="schedule-summary"><h2>Avatar schedule</h2>
          <p><strong>*</strong> Previously unchosen avatar returning after two complete filler rounds.</p>
          <ol class="schedule-list">${scheduleItems}</ol>
        </section>
        ${mdsPlot}
        <p>Select the button below to finish and download the trial-level CSV.</p></div>`;
    },
    choices: ['Finish & download data'],
    data: { trial_kind: 'debrief' },
  });

  await jsPsych.run(timeline);
}
