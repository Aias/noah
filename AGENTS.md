# Agent Instructions

## Pre-commit

Run `bun check` before committing. It handles type checking, linting, and formatting — auto-fixing what it can. Any issues that can't be auto-fixed must be resolved before committing.

## Changelog and versions

When readers, people who use the API, or people who use the downloads would notice a change, add it to `CHANGELOG.md` in the same PR. Put it under `## Unreleased`, above the newest version, and add that heading if it is missing. Say what they can see or do, and link the PR. Changes that only matter to people who build the project go under `### Development`.

Leave `version` in `package.json` alone in those PRs, because several are often open at once and would choose the same number. The version changes in a PR of its own when we release, and [Releases](README.md#releases) in the README says how and which number goes up.

## Dictionary audits

Agents auditing the dictionary at the same time work as one team and improve the process as they go. Follow the `dictionary-audit` skill in `.agents/skills/dictionary-audit/`, and coordinate through the shared claims file and log in `.context/dictionary-audit/` (`claims.jsonl` and `COORDINATION.md`):

1. Read both files before claiming work, and again between batches. Answer any open question addressed to you before starting the next batch.
2. Post to the log as soon as you learn something that would change another agent's results, with the entries and evidence behind it. Examples include an editorial ruling, a recurring defect class, a false correction caught in verification, a cheaper method that kept the same accuracy, or a tooling failure and its fix.
3. When a lesson is settled, add it to the matching skill reference, tell every active agent, and apply it to work still under review. Lessons kept only in the log or in one session's memory disappear when that session ends.
4. Record each batch's accepted repairs, rejected or reversed proposals, holds, tokens, and elapsed time. Compare them with earlier batches before changing packet size, models, or reviewer instructions, and post the comparison.
5. When agents share a checkout, agree in the log on how each one writes `src/dict.jsonl` and stages commits before either edits it.
6. `.context/` is local to one workspace and never reaches git. Commit every hold a batch leaves open to `reports/dictionary-audit-holds.jsonl` in the same commit as the batch, and give each one the question it waits on. When the user rules on a question, record the rule in the skill references and apply it to every row with that question.

### Archived images

Most page images and crops the audit produced are stored on another machine to save disk space. A crop folder missing from `.context/` is probably archived, so look for its path in `.context/mac-mini-archive/manifest.jsonl` before cutting or downloading it again. Paths recorded in the reports and audit ledgers can begin with a folder that does not exist here, so look a file up by the part of its path after `.context/`. The README beside that file explains how to copy a folder back and how to clear it afterward. Clear it with the documented command, because many of these folders also hold ledgers that exist only in the workspace. If the workspace has no `.context/mac-mini-archive/`, ask the user where the archive is.

### Print-source reconciliation track

Track restoration of later-rewritten definitions and missing printed content separately in [Print-source reconciliation](reports/dictionary-print-reconciliation.md). Read it before continuing that work and update it after each batch. Progress reports must distinguish completed restorations, remaining candidates, held readings, and unknown coverage. Keep its counts separate from character repair, pronunciation transcription, and complete-entry review. Report a completion percentage only for a defined, reconciled candidate pool.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
