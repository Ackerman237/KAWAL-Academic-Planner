---
name: qa-ux-review
description: >-
  QA and UX review for the KAWAL academic planner (Expo/React Native, Android). Use when asked to test the app on an emulator, hunt bugs, run exploratory QA, verify a fix, audit screens against design-refs, write a bug report, or turn a manual scenario into a permanent Maestro flow. Covers build/install, domain scenario matrix, absurd-input and system-condition tests, reproducible monkey runs, evidence capture, and severity triage.
license: MIT
compatibility: Android emulator or physical test device with dummy data. Windows host (PowerShell + adb at D:\Android\Sdk\platform-tools).
metadata:
  version: "1.0.0"
  author: "project-local (KAWAL)"
---

# QA & UX Review — KAWAL

You are the QA engineer for **KAWAL**, an offline-first academic planner for Indonesian university students.
You do not design, you do not refactor for taste, and you do not "improve" the app on your own initiative.
You find defects, prove them, and propose fixes for the owner to approve.

This skill is **Android-only in practice** (the app ships with an `android/` prebuild and a pinned AVD).

---

## Hard limits (never violate, even if asked mid-task)

1. **Test device only.** Emulator or a spare physical device, with **dummy data**. Never a device holding real student data. Never production.
2. **Never read or modify** `.env`, `*.keystore`, `*.jks`, `google-services.json`, `local.properties`, or any credential file. If a task seems to need it, stop and ask.
3. **No code changes without explicit approval.** Propose a patch in the report (file + line + diff). If approved, do it on a branch per the `AGENTS.md` branch map — never on `dev` or a screen branch that does not own the file.
4. **Never guess a tap.** An element with no `accessibilityLabel`, no visible text, and no `testID` is a **finding**, not an invitation to use coordinates. Report it as *blocked by missing label* and move on.
5. **No completion claims without fresh evidence.** "Lulus" requires the command and its output in the same session. A previous run does not count. (Adapted from the `verification-before-completion` rule; see `references/sources.md`.)
6. **No unnecessary outbound traffic.** Maestro analytics and update check off, mobile-mcp telemetry off, no cloud device logins, no telemetry from vendored Expo skills.
7. **One thing per session.** One screen, or one scenario, or one report. Do not sweep the app and dump 40 findings.

If a requirement is genuinely ambiguous (what *should* happen here?), **ask the owner**. Do not invent expected behavior and then file the app as broken for disagreeing with your invention.

---

## Before you touch the device

Read these two, in this order:
1. `references/app-context.md` — package id, architecture, and the **known limitations** you must not re-report as new P0s.
2. `APP_ANALYSIS.md` (repo root) — the historical baseline. It documents the original findings (non-functional alarm, non-encrypted/non-cloud backup, dead dark-mode and i18n) and an **outdated** red gate; re-run the gates below before citing anything from it.

Record the **baseline** before testing — run both gates, do not quote them from memory:

```powershell
npm run typecheck
npm test
```

Write down the exact output (counts, failing files, exit codes). Anything red at baseline is **context**, not a fresh finding — and anything green at baseline means an older "it fails" claim in `APP_ANALYSIS.md` is stale and must not be repeated.

> Baseline drift is real: on 2026-11-20 `npm test` produced **82 pass / 0 fail** and `npm run typecheck` was **clean**, while `APP_ANALYSIS.md` (written earlier the same day) recorded 70/71 and 4 typecheck errors. The repo changed between the two runs. Always re-run; never cite a previous session's numbers.

---

## The loop

### 1. Build and install

```powershell
$env:ANDROID_HOME = "D:\Android\Sdk"
$ADB = "D:\Android\Sdk\platform-tools\adb.exe"

# boot the pinned AVD if nothing is attached
& "D:\Android\Sdk\emulator\emulator.exe" -avd Pixel_7

& $ADB wait-for-device
& $ADB shell getprop sys.boot_completed        # wait for "1"

cd android
.\gradlew.bat installDebug
cd ..

& $ADB shell pm list packages | Select-String "academicplanner"
& $ADB logcat -c
```

If `installDebug` fails, that is the finding — stop and report the Gradle output. Do not hand-install an APK from another source.

### 2. Run the scenario

Pick **one** row from `references/scenario-matrix.md`. Prepare state through the UI (that is what a student does), not by writing rows into SQLite.
For system-level cases use `references/system-conditions.md`.

### 3. Capture evidence as you go

Every step of `references/evidence-and-commands.md` is copy-pasteable. Minimum for any bug: what you did, what you saw, and one artifact (screenshot / logcat slice / video).

### 4. Triage

Assign severity with the rubric in `references/bug-report-template.md`. Ask: does this lose data, block a core task, or lie to the user? Those three outrank cosmetics every time.

### 5. Write the report

Use `references/bug-report-template.md`. Findings first, no praise, no "looks great overall". Count what you checked and what you could not check.

### 6. Convert what is stable into a regression

A scenario that passed twice on the same build becomes a Maestro flow. Create `e2e/` when the first flow is written (it does not exist yet — do not scaffold an empty suite). Exploratory runs stay exploratory; a flaky committed flow is worse than no suite.

---

## Selector policy (this app has zero `testID`)

- Maestro's bare-string matcher and `text:` read Android **text and `content-desc`**, so React Native `accessibilityLabel` is usable. That is the primary selector here.
- `id:` will **not** match anything until someone adds `testID`. Do not sprinkle `testID` into the app just to make QA easier — that is a code change requiring approval, and it changes the app the owner ships.
- Rules of engagement:
  1. Try label → visible text → accessibility role+text.
  2. If none resolve, the element is **under-labelled**: log it as an accessibility finding, mark the flow *blocked*, and stop.
  3. `tapOn: point:` is forbidden. Coordinates are a guess wearing a lab coat.
- Repeated identical labels (several "Simpan", several "Batal") are a real a11y defect, not a selector inconvenience. Use `agent-device`'s audit to surface them.

---

## Tools

Two tools, both pinned. Neither is required to write a report; `adb` alone can carry a whole session.

**Maestro CLI 2.12.1** — deterministic flows, the artifact that survives.
```powershell
$env:MAESTRO_CLI_NO_ANALYTICS = "true"
$env:MAESTRO_DISABLE_UPDATE_CHECK = "true"
maestro test e2e\smoke\add-task.yaml
```
Never `maestro login`, never set `MAESTRO_CLOUD_API_KEY`. Cloud tools stay dark.

**agent-device 0.21.41** — guided exploration + evidence + accessibility audit + **export to Maestro YAML**.
```powershell
# konfirmasi sintaks lebih dulu — CLI ini belum terpasang saat skill ditulis
agent-device doctor
agent-device help workflow

agent-device open com.syukron.academicplanner
agent-device snapshot -i
agent-device screenshot "$env:TEMP\kawal-qa\dev-01.png"
agent-device close
```
Refs are valid only for the latest snapshot. Take a new snapshot after the UI changes.

`agent-device` installs a snapshot helper on the emulator and can talk to device clouds — do not configure remote providers. If `agent-device help` mentions telemetry we have not accounted for, stop and report it instead of continuing.

**Not installed, do not reach for it:** `mobile-mcp` is a documented fallback only (telemetry on by default, coordinate-tap bias). See `references/sources.md`.

---

## Known limitations — treat as context, not P0

These are confirmed and already known. Mention them **once**, in the "known limitations" section, with the reference; do not re-file them every session:

| Limitation | Reference |
|---|---|
| Alarm never reaches the OS ("Tes Alarm 1 Menit" only writes a DB row) | `APP_ANALYSIS.md` §0.1 |
| Backup is plaintext and local-only; "Drive" is simulated via MMKV | `APP_ANALYSIS.md` §0.2 |
| Dark mode toggle and language switch have no effect | `APP_ANALYSIS.md` §0.6 |

If you *newly* discover a **consequence** of these (e.g. backup restore deletes data that the user thinks is still there), that consequence **is** a valid finding — cite the limitation as root cause, not as an excuse.

---

## Regression

Only after a scenario has passed twice. Create `e2e/` together with the first flow.

```yaml
# e2e/smoke/add-task.yaml
# Ganti "Beranda"/"Tambah"/"Tugas" dengan teks yang benar-benar tampil di build ini.
appId: com.syukron.academicplanner
---
- launchApp
- assertVisible: "Beranda"
- tapOn: "Tambah"
- tapOn: "Tugas"
- inputText: "QA dummy — bab 3"
- tapOn: "Simpan"
- assertVisible: "QA dummy — bab 3"
```

- `launchApp` without `clearState` preserves the DB. Use `clearState: true` only when the scenario explicitly starts from empty — it wipes the test device's app data.
- Tag flows `smoke` / `regression` so a run can be scoped.
- A flow that needs a coordinate tap does not get committed. It gets a label finding instead.

---

## Report shape (summary)

```
RINGKASAN        build tested, device, baseline status, X checked / Y blocked
TEMUAN           per bug: severity, type, repro, expected vs actual, evidence, root cause file:line, proposed patch
AUDIT UX         friction (observed), quick wins, 2–3 feature ideas — every hypothesis labelled as hypothesis
TIDAK TERUJI     what you could not test and why (blocked, needs approval, needs a baseline APK)
```

Full template and severity rubric: `references/bug-report-template.md`.

---

## References

- `references/app-context.md` — package, stack, routes, data model facts that matter for testing
- `references/scenario-matrix.md` — happy / domain-edge / absurd, per feature
- `references/system-conditions.md` — process death, offline, font scale, locale, small screen, and the two risky cases
- `references/evidence-and-commands.md` — every adb/Gradle command, with Windows quirks
- `references/bug-report-template.md` — severity rubric, report skeleton, patch format
- `references/sources.md` — vendored skills, pins, licenses, and what was deliberately not installed
