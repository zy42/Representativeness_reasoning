import htmlButtonResponse from '@jspsych/plugin-html-button-response';
import htmlKeyboardResponse from '@jspsych/plugin-html-keyboard-response';
import instructions from '@jspsych/plugin-instructions';
import { initJsPsych, type DataCollection, type JsPsych } from 'jspsych';
import {
  STRATEGY_LABELS,
  createAvatars,
  createPairSchedule,
  initialHistory,
  payoff,
  sampleAvatarAction,
  updateHistory,
  type Action,
  type Avatar,
  type AvatarDecision,
  type DyadicHistory,
} from './stimuli';

const EXPERIMENT_VERSION = '0.2.0';
const SCHEMA_VERSION = '2';
const DEFAULT_TRIALS = 64;
type Timeline = Extract<Parameters<JsPsych['run']>[0], unknown[]>;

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
  const trialCount = readTrialCount();
  const avatars = createAvatars();
  const schedule = createPairSchedule(avatars, trialCount);
  const histories = new Map<string, DyadicHistory>(
    avatars.map((avatar) => [avatar.id, initialHistory()]),
  );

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
  });

  const welcome = {
    type: instructions,
    pages: [
      `<div class="intro"><p class="eyebrow">Decision study</p><h1>Meet your partners</h1>
       <p>You will make repeated decisions with a community of 16 independent avatars.</p>
       <p>Your goal is to earn as many points as possible.</p></div>`,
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

  schedule.forEach(([leftAvatar, rightAvatar], trialIndex) => {
    let participantAction: Action = 'cooperate';
    let selectedAvatar: Avatar = leftAvatar;
    let unchosenAvatar: Avatar = rightAvatar;
    let decision: AvatarDecision | null = null;

    timeline.push({
      type: htmlButtonResponse,
      stimulus: `<div class="decision action-with-partner">
        <p class="round-label">Round ${trialIndex + 1} of ${trialCount}</p>
        <div class="decision-pair">
          <span class="partner-state">${avatarCard(leftAvatar)}</span>
          <span class="partner-state">${avatarCard(rightAvatar)}</span>
        </div>
        <h2>Choose your move</h2>
        <p>Both avatars have already set their policies for this round.</p>
      </div>`,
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
        <h2>Choose your partner</h2><p>Only the selected partner’s move will be revealed.</p></div>`,
      choices: [avatarCard(leftAvatar), avatarCard(rightAvatar)],
      button_html: (choice: string) => `<button class="avatar-button">${choice}</button>`,
      data: {
        trial_kind: 'partner_choice',
        round: trialIndex + 1,
        left_avatar_id: leftAvatar.id,
        right_avatar_id: rightAvatar.id,
      },
      on_finish: (data: {
        response: number;
        participant_action?: Action;
        chosen_avatar_id?: string;
        unchosen_avatar_id?: string;
      }) => {
        selectedAvatar = data.response === 0 ? leftAvatar : rightAvatar;
        unchosenAvatar = data.response === 0 ? rightAvatar : leftAvatar;
        data.participant_action = participantAction;
        data.chosen_avatar_id = selectedAvatar.id;
        data.unchosen_avatar_id = unchosenAvatar.id;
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
        </div>`;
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
        });
      },
    });
  });

  timeline.push({
    type: htmlButtonResponse,
    stimulus: () => {
      const summary = summarizeTaskData(jsPsych.data.get());
      return `<div class="debrief"><p class="eyebrow">Session complete</p><h1>Your results</h1>
        <div class="stat-row"><div><strong>${summary.points}</strong><span>Total points</span></div>
        <div><strong>${Math.round(summary.participantCooperation * 100)}%</strong><span>Your cooperation</span></div>
        <div><strong>${Math.round(summary.avatarCooperation * 100)}%</strong><span>Partner cooperation</span></div></div>
        <p>Select the button below to finish and download the trial-level CSV.</p></div>`;
    },
    choices: ['Finish & download data'],
    data: { trial_kind: 'debrief' },
  });

  await jsPsych.run(timeline);
}
