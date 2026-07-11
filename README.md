# Grasp

Grasp is an adaptive evaluation engine that verifies whether students understand the work they submit. It gives teachers a short, submission-aware oral probe, evaluates the student's ability to explain and transfer the underlying ideas, and records the result in an evidence-backed competency profile.

The hackathon demo contrasts two equally polished submissions: Maya demonstrates transferable understanding, while Jordan's vague responses reveal that the work is not supported by understanding.

## Features

- Assignment and submission review workflow
- Adaptive two-turn understanding probes
- Specificity, reasoning, and transfer evaluation
- Student competency profiles
- Tamper-evident evidence ledger
- Portable competency passport export
- Canvas-style teacher experience

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Butterbase serverless functions and Postgres

## Run locally

```bash
npm install
npm run dev
```

The frontend calls the deployed Butterbase functions configured in `src/api.ts`.

## Production

The live demo is available at [grasp.butterbase.dev](https://grasp.butterbase.dev).

## Hackathon

Built for BetaHack: Reinvented Education in the Adaptive Evaluation Engines track.
