# Grasp

Two students hand in equally polished essays. One wrote it, one prompted it. The
submission cannot tell you which, so Grasp stops grading the artifact and asks the
student two questions about it instead.

**Live:** [grasp.butterbase.dev](https://grasp.butterbase.dev)

## How the probe works

A teacher opens a submission and starts a probe. The backend reads that specific
submission and generates a question about it, not a generic comprehension question:
for a binary search implementation it asks what changes if the array holds floats, or
which index gets returned when the target appears three times. For an essay arguing a
position it asks for the clearest case where the argument fails.

The student answers in their own words. The response is judged on three axes:

| Axis | The question behind it |
|---|---|
| Specificity | Are there details only someone who did the work would have? |
| Reasoning | Does the explanation hold together, or is it a restatement? |
| Transfer | Can they carry the idea to a case they were not handed? |

Turn two adapts to turn one, which is the part that separates understanding from
fluency. A student who wrote the thing narrows their own claim under pressure. A
student who did not produces another paragraph of confident generality.

The result lands in a competency profile backed by the probe transcripts, plus an
exportable credential.

## What is in this repo, and what is not

**This repo is the frontend only.** About 1,000 lines of React across `App.tsx` and four
components. The probe generation, the judging and the profile all live in Butterbase
serverless functions and Postgres, deployed separately; `src/api.ts` holds the five
endpoints it calls and nothing else. Cloning this and running it against your own
backend would mean writing that backend.

The demo carries two scripted students, Maya and Jordan, wired to fixed UUIDs in
`src/api.ts`. Their answers ship as canned text behind a **Demo fill** button so you can
walk the flow at a table without typing two paragraphs. The textarea takes free input
and the judging is live either way; the canned answers are a shortcut past the typing,
not a fake score.

## Where each decision happens

```mermaid
sequenceDiagram
  participant T as Teacher
  participant P as ProbeModal (this repo)
  participant B as Butterbase functions (not in this repo)
  T->>P: Verify, on one submission
  P->>B: POST start-probe, submission_id
  B-->>P: session_id, probe_type, probe_text, turn_number
  T->>P: types an answer, or Demo fill, then Submit
  P->>B: POST respond-to-probe, session_id and response
  B-->>P: transferred, signal, evidence, session_score,<br/>session_complete, verdict, next_probe
  alt next_probe came back
    P->>T: renders turn two, with no further request
  else session_complete
    P->>T: verdict panel, then get-student-profile
  end
```

The adaptive half of an adaptive evaluation engine is the part that is not here. `respond-to-probe` returns the judgment and the next probe in one payload, so turn two has already been chosen from turn one by the time anything renders. The frontend never asks a second time.

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> probing: start-probe returned a probe
  loading --> error: response carried error
  probing --> judging: Submit
  judging --> probing: response carried next_probe
  judging --> complete: response carried session_complete
  judging --> error: response carried error
```

`ProbeModal` has five phases and every edge out of `judging` is picked by a field in that one response body. There is no rubric, no scoring and no turn limit in this repo: the gauge renders `session_score` as handed to it, and the green or red verdict is a string comparison against `UNDERSTANDING_SUPPORTED`.

## Stack

React 19, TypeScript, Vite 8, Tailwind 4, and Butterbase functions over Postgres.

## Run it

```bash
npm install
npm run dev
```

It points at the deployed backend in `src/api.ts`, so it works out of the box and does
not need local services.

## Context

Built for BetaHack: Reinvented Education, in the Adaptive Evaluation Engines track.
