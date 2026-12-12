## Story / scope

- Requirement: <!-- requirements.md US-x / docs/roadmap.md Mx -->
- Summary: <!-- one paragraph -->

## Red evidence

- Commit: <!-- SHA -->
- Command: <!-- exact command, e.g. npm run test -w @volt/api -- test/unit/list-products.test.ts -->
- Intended failure: <!-- what failed and why -->

## Green evidence

- Commit: <!-- SHA -->
- Command + result: <!-- e.g. npm run test -w @volt/api (30 passed) -->

## Refactor evidence (or not needed)

- Commit: <!-- SHA, or "not needed" -->
- Notes: <!-- what changed / why skipped -->

## Full verification

- `npm run verify`: <!-- pass/fail + summary -->
- `npm run format:check`: <!-- pass/fail -->
- CI: <!-- link or "pending" -->

## Checklist

- [ ] Tests written first; red observed for the right reason
- [ ] Acceptance criteria from the story covered
- [ ] Unit and integration/component tests updated as appropriate
- [ ] Accessibility and error states handled in the UI (where relevant)
- [ ] Migrations included and applied (where relevant)
- [ ] Docs updated for public behaviour changes
- [ ] No skipped, weakened, or rewritten-to-pass tests
- [ ] Small, reviewable commit series with Conventional Commit messages

> Docs/process-only PRs may mark Red/Green/Refactor as "N/A: docs/process only".
