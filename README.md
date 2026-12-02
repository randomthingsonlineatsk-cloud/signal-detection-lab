# Signal Detection Lab

Screen a practice spontaneous-reporting database for disproportionality, then take each signal
through the steps of GVP Module IX: validation, prioritisation, assessment, and recommendation
for action, to closure. Everything runs in the browser; nothing is sent anywhere.

**Training only.** Nine fictional products and about 8,600 fictional case reports (2023 to
September 2026), generated from a fixed seed so every count and mission answer is the same on
every machine. Event terms use the app-made Study Medical Dictionary (SMD 1.1), not MedDRA.

## A database that extends itself

The cases up to 30 September 2026 are fixed, so every mission answer stays the same. After that,
each time the app opens it adds the cases received up to the end of the last full month, one quarter
at a time, each from its own seed: the same date gives the same cases on every machine, and a new
quarter never changes an earlier one. A quarter can be screened once it has ended. The Aggregate
Report Planner uses the same generator, so both apps hold the same Ostrevia cases with the same IDs.

## What is in it

- **Screening**: PRR with chi-squared (Yates) and the Evans criteria; ROR with a 95% confidence
  interval. Pick a product and a data lock point; see the cumulative trend of each event by
  quarter. Designated medical events with any case are listed for case-by-case review.
- **Case series**: counts, seriousness, reporter, completeness, time to onset, dechallenge,
  confounders, quarter of receipt and possible duplicates for any product-event pair.
- **Signals**: a record per signal with dated decisions and reasons, checked by rules SIG-01 to
  SIG-14 (for example: a flagged event with no decision, "listed" used for an unlisted term, an
  important risk with no RMP update, an evaluated signal not planned for the next PBRER).
- **Learn**: two short lessons and twelve quiz questions.
- **Missions**: S1 screens Ostrevia at 30 September 2026 and decides on nine candidates; S2 takes
  the myocardial infarction signal from validation to closure. Both are scored by rules.

## Hand-offs

- **Signals file** (`signal-lab/signals`): the signals of a product at a data lock point, for the
  Aggregate Report Planner (PBRER sections 15 and 16, DSUR section 8).
- **Labelling signal file** (`pv-app/labelling-signal`): a validated signal with proposed wording,
  for the Labelling Workbench ("Fill from a signal file").
- **Project file**: export and import all your work. Every saved object carries `userId` and
  `classId` (from `?class=` in the address).

## Regulatory context (checked December 2026)

Implementing Regulation (EU) 2025/1466 amended Implementing Regulation (EU) No 520/2012: every
marketing authorisation holder monitors EudraVigilance data, the EudraVigilance signal detection
pilot has ended, and holders are no longer expected to use the standalone signal notification
form. GVP Module IX Addendum I describes statistical thresholds as choices to tune.

## Develop

```
npm install
npm test
npm run dev
npm run build
```

React, Vite and IndexedDB; the build precaches itself for offline use. Licensed under Apache-2.0;
see LICENSE and NOTICE.

Built by Khan Gulrez Shagufa Fazal Ahmed
