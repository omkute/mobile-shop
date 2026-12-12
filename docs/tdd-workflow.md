# TDD Workflow

How Volt keeps test-first discipline visible and reproducible. Behaviour work
preserves a real red → green → refactor commit series; documentation/process
work may use a single reviewed commit.

## Cycle

1. **Red.** Write one behaviour/acceptance test that expresses the next
   requirement. Run the targeted test and confirm it fails for the intended
   missing or wrong behaviour, not a typo or missing import.
2. **Green.** Implement the smallest change that makes the test pass. Run the
   targeted tests; they must be green.
3. **Refactor (Blue).** Improve design only while tests stay green. Skip when
   nothing improves.
4. **Verify.** Run `npm run verify` (typecheck + lint + tests + build) and
   `npm run format:check` (formatting is not part of `npm run verify`) before
   reporting.

One behaviour per cycle. Never edit a test to match broken behaviour, skip a
test, or weaken an assertion.

## Tests and requirements

Tests are named after behaviours and map to user stories in `requirements.md`
(US-1 … US-15) and the milestones in `docs/roadmap.md`.

| Layer       | Location                                                           | When to use                            |
| ----------- | ------------------------------------------------------------------ | -------------------------------------- |
| Unit        | `apps/api/test/unit/*.test.ts`                                     | Pure use cases and domain rules, no IO |
| Integration | `apps/api/test/integration/*.test.ts`                              | HTTP + real PostgreSQL (`volt_test`)   |
| Component   | `apps/web/src/App.test.tsx`, `apps/web/src/features/**/*.test.tsx` | React behaviour with MSW               |
| Unit (web)  | `apps/web/src/features/**/product-format.test.ts`                  | Pure formatting helpers                |

Rules:

- Integration tests run against a real PostgreSQL database
  (`postgresql://volt:volt@localhost:5433/volt_test`). Do not mock the database
  or the behaviour under test.
- Every business rule has at least one test; domain/use-case coverage ≥ 90%.
- No skipped or weakened tests. If a test is wrong, fix it in a separate,
  explicit commit and explain why.

## Local commit protocol (per story)

Commits are created as the cycle happens, never reconstructed later. Use
Conventional Commits:

- `test(scope): ...` — records the actual red state. The test must compile and
  fail for the intended reason.
- `feat(scope): ...` or `fix(scope): ...` — records green. Targeted tests pass.
- `refactor(scope): ...` — optional, tests stay green.

Scope follows the codebase: `api`, `web`, `contracts`, `catalog`, etc.

Example (illustrative only — placeholder SHAs):

```text
abc1234 test(api): add failing login timing-safe comparison       # RED
def5678 feat(api): implement timing-safe credential check           # GREEN
9012abc refactor(api): extract credential verifier                 # BLUE
```

The complete test -> implementation -> optional refactor series is pushed and
merged, so recruiters can inspect and check out every SHA. Pushing a green tip
publishes its red ancestor(s) too. A branch may only be pushed when its current
tip is green: never push while red, and never push without an explicit user
request. Evidence PRs must merge with a merge commit that preserves the series;
do not squash or rebase, which erase or rewrite the evidence SHAs.

## Pull request evidence

Each behaviour PR must include, in the PR description:

- Story/requirement link (e.g. `requirements.md` US-5, `docs/roadmap.md` M3).
- Red commit SHA, the exact command run, and the intended failure.
- Green commit SHA, the command run, and the result.
- Refactor commit SHA, or an honest `not needed`.
- Full verification result (`npm run verify`) and CI result.

A reviewer can check out the test-only commit and rerun the command to reproduce
red where practical.

## What recruiters can inspect

1. `requirements.md` and `docs/roadmap.md` — the promised behaviour and DoD.
2. Behaviour-named tests — `test/unit`, `test/integration`, `*.test.tsx`.
3. The preserved commit sequence — red, green, optional refactor.
4. PR evidence — SHAs, commands, failures, results.
5. CI — `.github/workflows/ci.yml` runs `npm run verify` on every PR.

## M2 evidence (honest)

Milestone 2 landed as a single commit `8af4d58`
(`feat(catalog): add discovery and product details`). Observed red areas before
green: the `ListProducts` filter shape, web routing/typecheck, and the
direct-detail back regression. Green result: 30 API tests and 19 web tests, with
`npm run verify` green. Some additional edge tests were added against existing
behaviour, so not every M2 behaviour has an individual red commit.

This is a single commit, not a complete per-story TDD commit series. M3 onward
follows the stricter protocol above. M2 history is not rewritten.
