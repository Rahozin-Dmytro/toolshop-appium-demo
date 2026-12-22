---
name: project-audit
description: Use when asked to audit or review the whole project, its documentation, CI or GitHub repository, or to check that the README and docs still match the code. Not for reviewing one changed test (subagent test-reviewer) or fixing a flaky one (fix-flaky-test).
---

# Audit the whole project

Act as a lead SDET who sees this repository for the first time and has to decide whether its tests can be trusted. Look
for what would mislead a reader or hide a failure, not for a long list of remarks.

## Limits

- Read-only: change no files, make no commits or pushes, change no GitHub settings, re-run no workflows. Probes go on a
  copy outside the repository (`git archive HEAD`), deleted afterwards.
- `AGENTS.md` applies: never read `.env*` (except `.env.example`), `.auth/` or `*.har`; never print secrets.
- Read `CLAUDE.md`, `.claude/rules/` and `docs/` first: a documented trade-off is not a defect.

## What to check

1. **First impression:** what the project is, what it shows and where to look is clear from the README in 5 minutes;
   every link and badge works.
2. **Claims against facts:** every number and statement in the README and docs (tests, bugs, skips, causes of failures,
   "enforced" rules) is compared with the code, the published report or GitHub data.
3. **Tests:** one behaviour per `it`; independent; can fail; absence is asserted after an anchor; expected data does not
   come from the source under test; every `it.skip` has a registered bug.
4. **Architecture:** page objects without assertions, locator order, duplication, dead code, types.
5. **Stability:** waits, races, the shared API. Read the log of every red run on `main` and name its cause; a count of
   red runs is not an answer. Check that a failure in a hook leaves as much evidence as a failure in a test.
6. **CI:** permissions, pinned actions, caches, shards, report; the pipeline is red when it should be.
7. **Security:** secrets in the git history, personal data in commits, `npm audit`, the APK checksum.
8. **Traceability:** requirement → case → test → bug, in both directions; titles and statuses match.
9. **GitHub:** protection of `main`, checks at the time of each merge, alerts, Pages, description and topics.
10. **AI layer:** each forbidden pattern is really blocked by the hook and by ESLint (prove it with a probe file), and
    the split of work between the person and the agent is described honestly.

## How

1. Read the docs, then all code and workflows; run `npm run check`. Run slow independent checks in parallel.
2. Try to disprove every finding: look for the code or document that explains it. Keep only what survives.
3. Mark the evidence: **verified** (ran it or saw it) or **assumption** (and what would confirm it).

## Report

1. **Verdict** in one sentence, with the first thing to fix.
2. **Findings** by impact (blocker, should fix, minor): `file:line`, what is wrong, evidence, harm, a concrete fix.
3. **Strengths:** 3–5, each with a link to the code.
4. **Questions** the code leaves open: 5 a careful reviewer would ask its author.
5. **Not checked,** and why.

"No findings" is a valid result for any section. After the report, ask before fixing anything.
