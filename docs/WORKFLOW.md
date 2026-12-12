# Workflow: branches, PRs and QA gates

```
feat/<name> ──PR──▶ dev ──release PR──▶ main (production)
   must bring QA tasks     every QA task must be checked
```

## Branches

| Branch | Purpose | How changes arrive |
|---|---|---|
| `main` | Production. Every merge publishes a versioned release. | PR from `dev` only |
| `dev` | Integration. Every merge publishes an installable pre-release for QA. | PR from `feat/*` |
| `feat/<name>` | One feature or milestone. | Direct commits |

## QA tasks

QA tasks are Markdown checklists in the repo, so they are versioned, reviewed with the code,
and checked by CI.

```md
# QA: Scissors tool  (PR #12)

- [ ] Paste two images, press S, click 5 points, click the first point → the outside is hidden
- [ ] Drag a point after closing → the cut-out updates live
```

Each step is something a person does on Windows with the installed dev build, followed by
`→` and what they should see. See `qa/TEMPLATE.md`.

### Gate 1: feature → dev (`qa-attached`)

The PR must add or change a file under `qa/pending/` that has a `# QA:` title and at least one
unchecked `- [ ]` task. PRs that change nothing a person could test (docs, CI) can use the
`no-qa` label to skip it.

### Gate 2: dev → main (`qa-complete`, `source-is-dev`, `version-is-new`)

- The PR must come from `dev`.
- No file under `qa/pending/` may have an unchecked task.
- The version in `package.json` must not have a GitHub release yet, and must match
  `src-tauri/Cargo.toml`. The release PR's head is `dev` itself, so it picks up a bump merged
  into `dev` and re-runs this check.

### Doing QA

1. Each merge to `dev` publishes a pre-release named `dev-<sha>` under GitHub Releases.
   Install it.
2. Work through the files in `qa/pending/` on `dev`. Tick each box (`- [x]`) that passes.
3. For a failure, leave the box unchecked and open an issue; the fix comes in as a new
   feature PR.
4. When a file is fully ticked, move it to `qa/done/`. Commit the ticks and moves in a small
   `qa/<date>` PR to `dev` with the `no-qa` label.
5. When `qa/pending/` has nothing unchecked, bump `version` in `package.json` and
   `src-tauri/Cargo.toml` (and their lockfiles) in a small `no-qa` PR to `dev`, then open the
   release PR from `dev` to `main`. **Merge the bump into `dev` first and the release PR last:**
   merging the release PR publishes whatever `dev` holds at that moment. The `version-is-new`
   check blocks the release PR until the bump is in.

**Agents never tick QA boxes.** The `qa-attached` check prints any boxes a PR ticks, so a
reviewer can confirm a person did it.

## Branch protection (GitHub settings)

`scripts/setup-branch-protection.sh` applies these with `gh` (needs admin rights on the repo):

- **main**: require a PR; required checks `source-is-dev`, `qa-complete`, `version-is-new`, `Lint, typecheck, unit tests`,
  `Playwright (golden images)`, `Rust (clippy)`, `Windows build`; no force pushes or deletion.
- **dev**: require a PR; required checks `qa-attached`, `Lint, typecheck, unit tests`,
  `Playwright (golden images)`, `Rust (clippy)`, `Windows build`; no force pushes or deletion.

## Agentic loop for a milestone

1. The milestone issue holds the acceptance criteria.
2. An agent branches `feat/<milestone>` from `dev`, implements, and adds tests and the QA file.
3. The agent runs all checks locally and drives the browser build with Playwright, attaching
   screenshots to the PR.
4. The agent opens the PR to `dev` and runs `/code-review`, then fixes the findings.
5. The owner reviews and merges. CI publishes the dev build for QA.
