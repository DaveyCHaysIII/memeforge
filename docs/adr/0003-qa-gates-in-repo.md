# 3. QA tasks as files in the repo, enforced by CI

Status: accepted

## Context
Features go feature → dev → main. A feature must bring manual QA tasks to enter dev, and those
tasks must be done before the feature reaches main.

## Decision
QA tasks are Markdown checklists in `qa/pending/`. CI checks that feature PRs add one (gate 1)
and that release PRs have none unchecked (gate 2). Finished checklists move to `qa/done/`.

## Consequences
- QA history is versioned with the code and visible in PR diffs.
- No external tracker is needed, and the gates are plain scripts with unit tests.
- CI cannot prove a person ticked a box; it lists ticks in the check summary, and CLAUDE.md
  forbids agents from ticking them.
