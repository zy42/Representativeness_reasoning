# jsPsych Cognitive Experiment

A minimal, reproducible TypeScript scaffold for a browser-based color–word interference task using
jsPsych 8. The task balances congruent/incongruent conditions and red/blue responses, randomizes
trial order, scores accuracy, reports a short debrief, and downloads CSV data locally.

This is a development scaffold, **not an approved research protocol**. Obtain ethics review where
required, preregister the confirmatory analysis, justify sample size and trial count, add informed
consent, and configure secure data storage before collecting participant data.

## Requirements

- Node.js 22.12 or newer
- npm 10 or newer

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To pass an external participant identifier during development,
use `?participant=example-id`. Avoid identifiers that contain personal information.

## Validate and build

```sh
npm run validate
```

This checks formatting and types, runs unit tests, and creates a production build in ignored
`dist/`. Individual commands are `npm run format:check`, `npm run typecheck`, `npm test`, and
`npm run build`.

## Project structure

```text
.
├── .github/workflows/ci.yml  # Node 22 validation on pushes and pull requests
├── data/README.md            # Data schema/storage boundary; raw data are ignored
├── research/                 # Locked protocol, decision log, and evolving findings
├── src/
│   ├── experiment.ts         # jsPsych initialization and timeline
│   ├── main.ts               # Browser entry point
│   ├── stimuli.ts            # Balanced design, randomization, and scoring
│   ├── stimuli.test.ts       # Design/scoring unit tests
│   └── styles.css
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Data behavior

At completion the browser downloads `stroop-<participant>.csv`. No data are transmitted to a
server. Raw CSV/JSON files under `data/` are ignored. Add an approved, authenticated endpoint or a
research platform before production use; never commit participant data or secrets.

## Research and git conventions

The `research/` records adapt Orchestra Research's structured project memory to a behavioral
experiment. Before data collection, lock the protocol in a dedicated commit. Keep later results
separate so git history preserves the order of planning and observation. Suggested milestones:

- `research(init): initialize color-word experiment`
- `research(protocol): lock H1 color-word interference`
- `research(results): H1 — summarize outcome`
- `research(reflect): revise direction — reason`

Use focused feature branches and pull requests. CI must pass before merging to `main`. Do not mix a
confirmatory protocol change with its results in the same commit; label unplanned analyses as
exploratory.

## Upstream basis

- [jsPsych repository](https://github.com/jspsych/jsPsych): npm packages, TypeScript, tests,
  Prettier, Node engine constraints, and ignored build/dependency/coverage artifacts.
- [jsPsych npm setup tutorial](https://www.jspsych.org/latest/tutorials/hello-world/): import
  `initJsPsych`, install plugins separately, create a timeline, and run it with `jsPsych.run`.
- [jsPsych data reference](https://www.jspsych.org/latest/reference/jspsych-data/): access and save
  jsPsych data collections.
- [AI Research Skills autoresearch guidance](https://github.com/Orchestra-Research/AI-Research-SKILLs/blob/main/0-autoresearch-skill/SKILL.md): reusable `src/`, structured records, sanity checks,
  milestone commits, and protocol-before-results discipline.
