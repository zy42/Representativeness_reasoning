import htmlKeyboardResponse from '@jspsych/plugin-html-keyboard-response';
import instructions from '@jspsych/plugin-instructions';
import { initJsPsych, type DataCollection, type JsPsych } from 'jspsych';

import { COLORS, createBalancedTrials, scoreResponse, type StroopStimulus } from './stimuli';

const EXPERIMENT_VERSION = '0.1.0';
const SCHEMA_VERSION = '1';

function downloadData(jsPsych: JsPsych, participantId: string): void {
  const safeParticipantId = participantId.replace(/[^a-zA-Z0-9_-]/g, '_');
  jsPsych.data.get().localSave('csv', `stroop-${safeParticipantId}.csv`);
}

function summarizeTaskData(data: DataCollection) {
  const trials = data.filter({ trial_kind: 'stroop' });
  const correctTrials = trials.filter({ correct: true });
  const accuracy = trials.count() === 0 ? 0 : correctTrials.count() / trials.count();
  const meanRt = correctTrials.select('rt').mean();

  return {
    accuracy,
    meanRt: Number.isFinite(meanRt) ? meanRt : null,
  };
}

function buildTaskTrial(stimulus: StroopStimulus) {
  return {
    type: htmlKeyboardResponse,
    stimulus: `<div class="stroop-word" style="color: ${COLORS[stimulus.ink]}">${stimulus.word.toUpperCase()}</div>`,
    choices: ['f', 'j'],
    trial_duration: 2_000,
    response_ends_trial: true,
    post_trial_gap: 300,
    data: {
      trial_kind: 'stroop',
      word: stimulus.word,
      ink: stimulus.ink,
      congruency: stimulus.congruency,
      correct_key: stimulus.correctKey,
    },
    on_finish: (data: { response: string | null; correct?: boolean }) => {
      data.correct = scoreResponse(data.response, stimulus.correctKey);
    },
  };
}

export async function runExperiment(): Promise<void> {
  const participantId =
    new URLSearchParams(window.location.search).get('participant') ?? crypto.randomUUID();

  const jsPsych = initJsPsych({
    show_progress_bar: true,
    auto_update_progress_bar: true,
    on_finish: () => {
      downloadData(jsPsych, participantId);
    },
  });

  jsPsych.data.addProperties({
    participant_id: participantId,
    experiment_version: EXPERIMENT_VERSION,
    schema_version: SCHEMA_VERSION,
    user_agent: navigator.userAgent,
  });

  const welcome = {
    type: instructions,
    pages: [
      `<h1>Color–Word Task</h1>
       <p>This demonstration measures response speed and accuracy.</p>
       <p>Press <strong>Next</strong> to read the instructions.</p>`,
      `<p>Respond to the <strong>ink color</strong>, ignoring the word.</p>
       <p>Press <kbd>F</kbd> for <span style="color: ${COLORS.red}">red</span> and
       <kbd>J</kbd> for <span style="color: ${COLORS.blue}">blue</span>.</p>
       <p>Respond as quickly and accurately as you can.</p>`,
    ],
    show_clickable_nav: true,
    allow_backward: false,
    data: { trial_kind: 'instructions' },
  };

  const taskTrials = createBalancedTrials(2).map(buildTaskTrial);

  const debrief = {
    type: htmlKeyboardResponse,
    choices: 'NO_KEYS',
    stimulus: () => {
      const { accuracy, meanRt } = summarizeTaskData(jsPsych.data.get());
      const accuracyPercent = Math.round(accuracy * 100);
      const rtText = meanRt === null ? 'not available' : `${Math.round(meanRt)} ms`;

      return `<h2>Complete</h2>
        <p>Accuracy: <strong>${accuracyPercent}%</strong></p>
        <p>Mean correct response time: <strong>${rtText}</strong></p>
        <p>Your data will download automatically. You may now close this page.</p>`;
    },
    data: { trial_kind: 'debrief' },
  };

  await jsPsych.run([welcome, ...taskTrials, debrief]);
}
