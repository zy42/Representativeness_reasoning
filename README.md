# Counterfactual Trust Game

A browser-based jsPsych 8 Prisoner's Dilemma and partner-choice task. Each round, a participant
views two avatars while committing to cooperate or defect, chooses one of them as a partner, and
observes only the selected avatar's move and payoff.

## Behavioral design

The eight visually distinct avatars are randomly assigned across four policy families, with two
avatars per family:

- **Noisy Always Cooperate:** intends to cooperate on every encounter.
- **Noisy Always Defect:** intends to defect on every encounter.
- **Noisy Tit-for-Tat:** cooperates initially, then copies the participant's previous action toward
  that avatar.
- **Noisy Grim Trigger:** cooperates until the participant has defected against that avatar, then
  intends to defect thereafter.

Each family contains avatar-specific error rates of .10 and .22. If an avatar intends
to cooperate, its cooperation probability is `1 - errorRate`; otherwise it is `errorRate`.
Every avatar maintains a separate interaction history. Choosing avatar A never changes avatar B.
Visual appearance is not mapped systematically to strategy.

The first round seeds a delayed probe. The two avatars from that source round are then withheld for
two complete filler rounds. On the following probe round, the source round's unchosen avatar
returns against an eligible comparison avatar. That probe also seeds the next cycle, producing
`source → filler → filler → probe/source`. The returning avatar's left/right position is randomized.

Before play, participants see all eight avatars together for familiarization. After play, they
rate all 28 unique avatar pairs on visual similarity. The debrief uses those ratings to construct
a two-dimensional classical MDS map, with each avatar marked by its chosen/unchosen frequency.

The default session contains 64 rounds. During development, append `?trials=8` (1–128 allowed)
for a shorter run.

## Run

```sh
npm ci
npm run dev
```

With the development server running, open the [local experiment](http://127.0.0.1:5173/).
For a quicker check, open the [8-round preview](http://127.0.0.1:5173/?trials=8).
For researcher diagnostics, open the
[experimenter version](http://127.0.0.1:5173/?experimenter=1), or the
[8-round experimenter preview](http://127.0.0.1:5173/?experimenter=1&trials=8).

The experimenter version displays cumulative chosen and unchosen avatar lists during every game
round. Do not use that link for participants.

Use `npm run validate` to check formatting, types, tests, and the production build.

## Data

At completion, the browser downloads `cooperation-<participant>.csv`. Data are not transmitted.
Use `?participant=example-id` only with non-identifying development IDs. This is a research
prototype, not an approved protocol; obtain ethics review and configure approved data handling
before participant collection.

## Implementation references

- [jsPsych timeline](https://www.jspsych.org/v8/overview/timeline/)
- [html-button-response plugin](https://www.jspsych.org/v8/plugins/html-button-response/)
- [html-keyboard-response plugin](https://www.jspsych.org/v8/plugins/html-keyboard-response/)
