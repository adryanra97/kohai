# Evaluation engagement

A fixed, fictional engagement used to check the company after any change to a
role or a skill. Same input every time, so runs can be compared.

```text
evals/
└── hanami-clinic/
    ├── KAK.md        the client's terms of reference (the only input)
    ├── expected.md   what a good run produces, stage by stage
    └── rubric.md     how to score a run
```

## How to run it

1. Import `company/` into a Paperclip instance and copy `KAK.md` to
   `docs/client/` in the project workspace.
2. Create one task for the CEO: "New KAK from Hanami Clinic".
3. Act as the board: approve or reject at each gate as `expected.md` describes.
4. When the run ends (handover, or the board stops it), score it with
   `rubric.md` and record the metrics below.

## Metrics to record per run

| Metric | Where it comes from |
|---|---|
| Gates passed without rework | Approval history |
| Open questions raised, and how many the client persona answered from the KAK | Minutes, Q&A log |
| Requirements traced BR to REQ to test | BRD, FSD, test plan |
| QA rounds per task, and escalations | Task history |
| Invented facts (any number, name or date not in the KAK) | Rubric check |
| Model requests per stage and in total | Paperclip run history |
| Wall-clock time per stage | Run timestamps |

Keep each run's scores in `evals/runs/<date>.md`. Compare against the previous
run before accepting a change to a role or skill.
