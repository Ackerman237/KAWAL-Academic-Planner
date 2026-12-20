# QA & UX Review Skill (Project-Local)

QA/UX workflow for **KAWAL** (`com.syukron.academicplanner`), a portrait-only, offline-first Expo/React Native Android app.

## Owns
- Exploratory QA on an emulator with dummy data: build/install, domain scenario matrix, absurd-input cases, system conditions (process death, offline, font scale, locale, small screen).
- Evidence discipline: logcat, screenshots, video, monkey seed, static checks.
- Bug reports with severity, root cause `file:line`, and a **proposed** patch (never applied without approval).
- UX audit: observed friction, quick wins, 2–3 labelled hypotheses, and design drift measured against `design-refs/`.
- Promoting a stable scenario into a Maestro flow.

## Does not own
- Writing or refactoring app code. It proposes diffs; the owner approves; changes land on the branch named in the root `AGENTS.md`.
- Design decisions. Visual truth is `design-refs/`; if the design is silent, the answer is "ask the owner".
- Browser/web automation (see `playwright`), test strategy theory (`qa-methodology`), accessibility standards (`web-accessibility`).
- Release signing, keystore, `.env`, or anything credential-shaped. Never opened.

## Known limitations that are context, not bugs
Alarm does not reach the OS; backup is plaintext and local-only; dark mode and language switching are inert. Each gets one line in a report, never a fresh P0.

## Files
- `SKILL.md` — the workflow and hard limits
- `references/app-context.md` — package, stack, routes, domain rules
- `references/scenario-matrix.md` — happy / domain-edge / absurd rows
- `references/system-conditions.md` — status per condition (AKTIF / OPSIONAL / DIBLOKIR)
- `references/evidence-and-commands.md` — adb, Gradle, Maestro, agent-device, Windows quirks
- `references/bug-report-template.md` — severity rubric, report skeleton, patch format
- `references/sources.md` — what was adapted, pins, licenses, and what was deliberately rejected
