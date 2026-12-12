# Architect Workflow

A cost-tiered OpenCode setup for this repository: one strong reasoning model
does the planning and verification, while free promo models do exploration and
implementation.

> This is a **V2** OpenCode configuration. It uses `permissions` as ordered
> rules, `default_agent`, and agent Markdown files. Do not copy legacy V1 fields
> (`permission`, `tools`, `temperature`, `maxSteps`) into these files.

## Agents

| Agent       | Mode     | Model                          | Job                                                                                                                                   |
| ----------- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `architect` | primary  | `opencode-go/kimi-k3.1-pro`    | Plans, writes specs, delegates, verifies. **Cannot edit files.** Shell is limited to `git status`, `git diff`, `git log`, `git show`. |
| `builder`   | subagent | `opencode-go/beam-contributor` | Implements specs with TDD, edits files, runs tests.                                                                                   |
| `scout`     | subagent | `opencode-go/beam-contributor` | Read-only exploration and code summaries.                                                                                             |
| `reviewer`  | subagent | `opencode-go/deepseek-v4-pro`  | Independent read-only review of the diff.                                                                                             |

`architect` is the default agent and can launch only `builder`, `scout`, and
`reviewer`. The builder is the only agent allowed to edit files. Scout and
reviewer have no edit or arbitrary shell access.

## Flow

1. You describe a task to `architect`.
2. It inspects just enough code and, for non-trivial work, shows a plan.
3. It writes a self-contained spec and hands it to `builder`.
4. `builder` implements test-first and runs the relevant tests plus `npm run verify`.
   For behaviour work, when the spec requests a TDD commit series, the builder
   creates genuine local commits as each red/green/refactor cycle happens
   (`test(...)`, `feat(...)`/`fix(...)`, optional `refactor(...)`). Docs and
   process-only tasks may stay as one reviewed commit.
5. `architect` inspects the full change with `git status`, `git diff`,
   `git log`, and `git show`, including the commit series from the base. Confirm
   tests were added for the behaviour, no unrelated files changed, and no tests
   were skipped or weakened.
6. `reviewer` checks the result; blocker/major findings go back to the same
   builder session as separate fix commits.
7. Only after review passes is the series final. No push happens unless the user
   explicitly requests it. When pushed, the complete red/green/optional refactor
   series is published with a green tip so ancestor SHAs stay inspectable; merge
   evidence PRs with a merge commit, not squash or rebase. See
   `docs/tdd-workflow.md`.

## Usage

Open OpenCode at the repository root, or in any subfolder of it. A new session's
header should show:

```text
architect · kimi-k3.1-pro
```

Existing sessions keep the model they were started with, so **start a new
session** after changing this configuration. OpenCode reloads config on save;
use `/reload` to force a full reload.

## Cost notes

- `builder` and `scout` use `beam-contributor`, which does not draw from the Go
  allowance.
- `architect` and `reviewer` draw from the shared Go allowance. Kimi has a
  roughly $60-equivalent monthly allowance on Go; DeepSeek V4 Pro has a roughly
  $15-equivalent allowance.
- Beam Contributor is free because prompts and completions are used for
  training. If that is not acceptable, switch `builder` and `scout` to
  `opencode-go/subq-savant-1.4-free` (no training, 4M context, beta, requests
  retained for misuse review).
- The free promo models are limited-time offers. When one ends, change the
  `model:` line in the relevant agent file.
- Keep **Use balance** disabled in the Go console unless you want paid fallback
  after limits.

## Changing models

Edit the frontmatter at the top of the agent file:

```yaml
---
model: opencode-go/beam-contributor
---
```

Useful alternatives:

| Model                                 | Notes                                              |
| ------------------------------------- | -------------------------------------------------- |
| `opencode-go/beam-contributor`        | Free, 1M context, coding/agentic, training on data |
| `opencode-go/subq-savant-1.4-free`    | Free, 4M context, no training, beta                |
| `opencode-go/iceman-contributor-free` | Free, 262K context, training on data               |
| `opencode-go/deepseek-v4-pro`         | Paid, cheap, strong reasoning                      |
| `opencode-go/kimi-k3.1-pro`           | Paid, strongest reasoning, higher cost             |

After editing, OpenCode reloads config automatically; `/reload` forces it.
Verify with:

```sh
opencode debug agents
```

To check only the project agents and their models:

```sh
opencode debug agents | jq '.[] | select(.id=="architect" or .id=="builder" or .id=="scout" or .id=="reviewer") | {id, mode, model}'
```

## Layout

```text
.
├── opencode.jsonc              # default agent + default model
├── docs/
│   └── architect-workflow.md   # this file
└── .opencode/
    └── agents/
        ├── architect.md
        ├── builder.md
        ├── scout.md
        └── reviewer.md
```

This configuration is project-local: it applies to this folder and everything
below it. Other projects are unaffected, and moving or copying the folder moves
the workflow with it.

## Guardrails encoded in the agents

- **Architect:** no edits, no arbitrary shell, no Code Mode, one builder at a
  time on overlapping files, scoped spec required.
- **Builder:** test-first only, no test weakening, no scope creep. Creates local
  commits only when the spec requests a TDD series or the architect asks, per
  `docs/tdd-workflow.md`. Runs `npm run verify` before reporting.
- **Scout:** no edits, no shell, no subagents. Returns paths, symbols, and line
  references.
- **Reviewer:** no edits, no test execution, git-inspection shell only. Reports
  severity-ranked findings with file and line references, or "No blocking
  findings" plus residual risks.
