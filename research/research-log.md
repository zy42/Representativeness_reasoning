# Research log

## 2026-09-30

- Replaced deterministic next-round recurrence with a two-complete-trial delay.
- Added repeating source → filler → filler → probe/source cycles.
- Withheld both source avatars during fillers and used distinct filler identities where possible.
- Added schedule-role, source-round, and intervening-trial fields to the trial data and debrief.

## 2026-08-24 — repository initialization

- Created a minimal color–word interference task as a runnable jsPsych scaffold.
- Locked the demonstration protocol before collecting any results.
- Separated reusable experiment code, protocol records, tests, and runtime data handling.
- No participant data have been collected.

## 2026-09-30 — familiarity and representational geometry

- Added pre-task familiarization with all eight avatars.
- Added a researcher-only live choice-history panel.
- Added all 28 pairwise visual-similarity judgments and a classical MDS debrief map.
- No participant data have been collected.

## 2026-09-30 — critical transitions

- Reduced the active pool to eight avatars, two per strategy family.
- Scheduled every post-initial round as a previous-unchosen versus previously absent comparison.
- Added transition-specific data fields, the realized avatar schedule, and exact points out of the
  maximum possible total to the debrief.
- No participant data have been collected.

## 2026-09-29 — cooperation task

- Replaced the color–word demonstration with a 16-avatar Prisoner's Dilemma task.
- Implemented noisy AllC, AllD, Tit-for-Tat, and Grim Trigger policies.
- Kept an independent dyadic history for every avatar; unchosen avatars do not act or update.
- Added balanced avatar scheduling, outcome feedback, debriefing, CSV export, and policy tests.
- No participant data have been collected.
