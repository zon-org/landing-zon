# Centralize agent config into `zon-org/agent-config`

Objective: move shared agent config (`AGENTS.MD`, `.agents/skills/`) into `zon-org/agent-config`; keep the consumer repos clean; provide a sync script + README for org members.
Branch: n/a (operates on `main` of `agent-config`, `calculadora-zon`, `docs-zon`, `landing-zon`). Delivery: local commits first; push requires explicit user approval.
Test runner: n/a (git/file operations); verification is idempotent re-sync + `git status` clean.

## Specs

- S1. `zon-org/agent-config` is the single source of truth for `AGENTS.MD` and `.agents/skills/`.
- S2. Mechanism (user choice): copies + sync script. NOT symlinks, NOT submodules.
- S3. Synced copies in consumer repos are git-ignored (`.agents/`, `AGENTS.MD`) so repos stay clean and do not drift; the script materializes them locally after clone.
- S4. `AGENTS.MD` source = calculadora's latest version, with the two repo-specific lines made conditional: the `PLAN-IMPLEMENTACION.md` clause and the `scripts/check-issue-text.ps1` checker bullet ("if the repository provides ...").
- S5. Sync must be idempotent and cross-platform: `scripts/sync.ps1` (Windows) and `scripts/sync.sh` (mac/Linux); with no args it syncs all sibling git repos of `agent-config`.
- S6. `.github/` issue/PR templates stay per-repo (GitHub cannot read them from another repo). `PLAN-IMPLEMENTACION.md` and `scripts/check-issue-text.ps1` stay in calculadora (repo-specific).
- S7. README in `agent-config` documents onboarding for org members (clone as sibling, run sync, never edit copies). No Developer Mode / admin / symlinks required.
- S8. Consumer repos: remove tracked `.agents/` + `AGENTS.MD`, add them to `.gitignore`, commit, then sync locally; final `git status` must be clean.

## Tasks

- T1 (S1,S4,S5,S7) Seed `agent-config`: skills + AGENTS.MD (conditional tweaks) + README + sync.ps1/sync.sh + .gitignore. Route: inline. Status: done (9add559).
- T2 (S8) calculadora-zon: rm + gitignore + commit + sync + verify. Route: inline. Status: done (497f58e).
- T3 (S8) docs-zon: rm + gitignore + commit + sync + verify. Route: inline. Status: done (2ff1312).
- T4 (S8) landing-zon: no `.agents`/`AGENTS.MD` to remove; add `.gitignore` entries + sync + verify. Route: inline. Status: done (working tree; not committed — part of landing's own work).
- T5 (all) Verify idempotent re-sync keeps `git status` clean in all three consumer repos. Route: inline. Status: done.
- T6 delivery: ask user before pushing any remote. Status: done — user approved; pushed agent-config (new main), calculadora-zon, docs-zon.

## Log

- L1 (verbatim user request): "mira, la version mas actualizada esta en "calculadora". acabo de crear un repo "agents-config" la idea es mover todas las config de los agentes (agents.md, skills, .agents/) a ese repo y dejar los otros repos limpios, quiero que me ayudes a hacer eso. la idea es hacer un symlink desde ese repo ADENTRO de los otros repos, para que cuando trabaje en "calculadora" el agente use las config del repo "agents-config". y deberiamos agregar un readme con instrucciones para los demas integrantes de la org"
- L2: User chose mechanism = "Copias + script de sync" (not symlink, not submodule).
- L3: Findings — real repo name is `agent-config` (singular), private, empty, already cloned locally (no commits). Windows dir-symlink fails without admin; junction works; `core.symlinks=false`. `.github/` templates cannot be shared across repos. AGENTS.MD is Java/Maven-flavored (calc-specific).
- L4: Design decision — copies are git-ignored in consumer repos (honors "clean repos", prevents drift); one shared AGENTS.MD with 2 conditional lines; sync both platforms.
- L5: Local clones — calculadora at batch-encuestas (main, 50f0f39), docs at docs (main, 80dfbe5), landing at landing (feat/brutalist-editorial-landing). 17 skills identical in both.
- L6: T1 done — agent-config seeded: AGENTS.MD (2 lines made conditional), .agents/skills (17), README, scripts/sync.ps1 + sync.sh, .gitattributes. Commit 9add559 (root, local, not pushed).
- L7: T2/T3/T4 done — calculadora 497f58e, docs 2ff1312 (git rm .agents+AGENTS.MD, add to .gitignore, commit) then re-synced; landing .gitignore updated + synced (no commit; its own work untouched). All consumer statuses clean; .agents/AGENTS.MD present on disk and ignored (17 skills each).
- L8: T5 verified idempotent (re-sync keeps calc/docs status=0). T6 pending: push awaits user approval.
- L9: T6 done — user approved push. Pushed: agent-config new branch main (9add559), calculadora-zon 50f0f39..497f58e, docs-zon 80dfbe5..2ff1312. All three ahead=0 dirty=0 upstream=origin/main. landing not pushed (its .gitignore/index.html/odd/styles.css are the user's own uncommitted work).
- L10: Automation (post-push request). Added versioned `hooks/post-commit` + `hooks/post-merge` (sh) that call `scripts/sync.sh` into all siblings on any commit/merge in agent-config. Enabled via `git config core.hooksPath hooks` (one line per clone). Committed as 0410bcf (local, not pushed). README updated: Setup step 2 = enable hook; new "Automation (git hooks)" section; Updating flow now automatic. `.gitattributes` adds `hooks/* eol=lf`. Hooks verified: index mode 100755, LF, hook fires on commit. Gotcha: running the hook while an OpenCode session is live in a sibling repo can disrupt/crash it (deleting that repo's `.agents` mid-session) — commit agent-config from a terminal or when no agent is live in the targets. Local agent-config landed .agents intact (17).
- L11: Auto-pull (user chose "AGENTS.md rule + update script", not scheduler). Added scripts/update.ps1 + update.sh: `git pull --ff-only` agent-config (hook suppressed via `-c core.hooksPath=__none__` so the pull never re-syncs a hot repo) then sync with `-Exclude <current repo>`. Added `-Exclude`/`--exclude` to sync.ps1/sync.sh (and accurate "Synced N" count). Added rule to shared AGENTS.MD "Git synchronization": before any task, run `../agent-config/scripts/update.ps1|update.sh`; skip if agent-config absent. README "Staying up to date (auto-pull)". Committed aa15273 (amended; hook suppressed). Verified from landing: pull up-to-date, synced calc+docs, skipped landing, Synced 2. All three repos hasUpdateRule=True + 17 skills. Known nuance: the repo you run update from is excluded (stays stale until updated from elsewhere/terminal) — intentional to avoid deleting a hot .agents mid-session. update.sh not executed on this Windows box (only ps1 path tested). Landed .agents intact; landing git status only user files.
- L12: Pushed aa15273 (`9add559..aa15273`). Then fixed a regression I introduced in aa15273: adding `-Exclude` as a 2nd positional param made `sync.ps1 <repo>` bind the repo to Exclude (auto-detected instead). Also missing paths blew up (Resolve-Path, exit 1). Fix 42aebe4: exclusion now via `AGENT_SYNC_EXCLUDE` env var (update sets it), single `$Repos` param restored; missing/non-git targets warn+skip, exit 0. Verified CASE A non-git dir -> Synced 0, CASE B missing path -> warn+skip exit 0, CASE C update from landing -> Synced 2 skip landing. Pushed `aa15273..42aebe4` (ahead 0).
- L13: Created onboarding tasks (user request, High priority). GitHub issues in zon-org/agent-config, English bodies (--body-file UTF-8), assigned: #1 Tomilomi (Tom), #2 lucila-olguin (Luci). Added to Project #1 (Calculadora): Status=Todo, Area=infra. Priority=High via org issue-field (field 50837136, value 89021479) using REST issue-field-values (API 2026-03-10). Verified via GET + project item-list. Bodies: clone agent-config as sibling, enable hook (core.hooksPath hooks), initial sync (sync.ps1/sh), verify git-ignored, keep fresh with update.ps1/sh.
