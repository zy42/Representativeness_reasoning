# Counterfactual Trust Game

A browser-based jsPsych 8 Prisoner's Dilemma and partner-choice task. Each round, a participant
views two avatars while committing to cooperate or defect, chooses one of them as a partner, and
observes only the selected avatar's move and payoff.

## Behavioral design

The 16 visually distinct avatars are randomly assigned across four policy families, with four
avatars per family:

- **Noisy Always Cooperate:** intends to cooperate on every encounter.
- **Noisy Always Defect:** intends to defect on every encounter.
- **Noisy Tit-for-Tat:** cooperates initially, then copies the participant's previous action toward
  that avatar.
- **Noisy Grim Trigger:** cooperates until the participant has defected against that avatar, then
  intends to defect thereafter.

Each family contains avatar-specific error rates of .08, .14, .20, and .26. If an avatar intends
to cooperate, its cooperation probability is `1 - errorRate`; otherwise it is `errorRate`.
Every avatar maintains a separate interaction history. Choosing avatar A never changes avatar B.
Visual appearance is not mapped systematically to strategy.

The default session contains 64 rounds. During development, append `?trials=8` (1–128 allowed)
for a shorter run.

## Run

```sh
npm ci
npm run dev
```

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
