# AGENTS.md — Multi-Agent Collaboration Guide (Antigravity + ChatGPT / Codex)

This repository is collaboratively maintained by the **User**, **Antigravity (local workspace)**, and **ChatGPT / Codex Cloud (via GitHub)**.

## 1. Core Sync Principle
- **`main` is the single source of truth.** Always keep `main` clean, tested, and mergeable.
- **GitHub is the sync bridge.** All code, docs, and context handoffs are synchronized through Git commits and Pull Requests.
- **Read before acting:** At the start of every session or task, read:
  1. `AGENTS.md` (this file — collaboration rules)
  2. `HANDOFF.md` (latest context, decisions, and handoff notes)
  3. `TASKS.md` (active task claims and file locks)

## 2. Parallel Work & Branching Protocol (Avoid Conflicts)
To allow Antigravity and ChatGPT/Codex to work **simultaneously** without overwriting each other:

1. **Always sync first:** Fetch/pull latest `origin/main` before starting new work.
2. **Use isolated branches for parallel work:**
   - Antigravity branches: `agy/<short-task-name>`
   - ChatGPT / Codex branches: `codex/<short-task-name>` (or Codex-generated PR branches)
   - Only commit directly to `main` for tiny docs/config updates when no other agent is modifying the same files.
3. **Claim file scope in `TASKS.md`:** Before editing code in parallel, record the task and target directory/files in `TASKS.md` so the other agent avoids touching overlapping files.
4. **Small, atomic commits:** Commit frequently with clear messages (`feat:`, `fix:`, `docs:`, `chore:`).
5. **Merge via PR or clean rebase/merge:** After merging a branch to `main`, immediately pull `origin/main` locally and update `HANDOFF.md` / `TASKS.md`.

## 3. Handoff & Context Sync Checklist
Before ending a session or pushing changes for the other agent to continue:
- [ ] Run relevant checks/tests (if applicable).
- [ ] Update `TASKS.md` (mark completed tasks `DONE`, release file locks, or add follow-ups).
- [ ] Append a concise entry to `HANDOFF.md` summarizing what changed, key decisions, open questions, and next steps.
- [ ] Commit and push to GitHub (never commit `.env`, tokens, or private credentials).

## 4. Communication Style & Conventions
- Prefer concise Chinese (or bilingual technical terms) in docs and commit summaries unless a specific file specifies otherwise.
- Do not delete or rewrite another agent's unmerged work without explicit user approval.
