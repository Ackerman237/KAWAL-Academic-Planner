# Sources, Pins, and What Was Not Installed

Verification date: **2026-11-20**. Facts (stars, license, `pushed_at`) came from the GitHub API and npm registry on that date; they drift, so re-check before reusing this page as an argument.

Nothing below was installed, run, or cloned as part of writing this skill. The pins exist so that a later install is reproducible.

---

## Adapted (concept, rewritten for KAWAL)

| Source | Pin | License | What was taken |
|---|---|---|---|
| `obra/superpowers` → `skills/verification-before-completion/SKILL.md` | commit `22f0b463e7a5e579904dd6211a520321035526f7` (v7.0.2) | MIT | The **Iron Law**: no completion claim without fresh verification evidence; the "claim vs required evidence" table idea (rewritten in `evidence-and-commands.md` §9) |
| `callstack/agent-device` → `skills/dogfood/SKILL.md` | commit `0b9186494f80a7fe01523ae7615bf2599aaf659d` | MIT | Exploratory loop (open → snapshot → act → capture → close) and the discipline of restricting allowed tools and refusing to auto-install `@latest` |
| `callstack/agent-device` → `skills/android-emulator/SKILL.md` | same commit | MIT | **Not read** — listed only as an available reference for AVD boot/stop commands |
| `expo/skills` → `expo-design-system`, `expo-router`, `expo-project-structure` | commit `88d9bd79f3fa8452a778fbac65bae162c0b32ce4` | MIT | Drift-audit framing (hardcoded values → token drift), route/stack/modal semantics, thin-`app/` structure — mapped onto `AGENTS.md` rules 3, 4, 7 |

All four were **adapted, not copied verbatim**. MIT permits copying with attribution; the text here is rewritten so the rules match KAWAL instead of a generic app.

⚠️ **Stripped before any vendoring:** Expo's skills end with a *"Submitting Feedback"* block that can run `npx @expo/agent-cli feedback` and send project + environment details to Expo. That block must not survive into this repo. If a future contributor vendors an Expo skill wholesale, delete that section first.

---

## Tools referenced (not installed by this skill)

| Tool | Pin | License / status on 2026-11-20 | Why this pin |
|---|---|---|---|
| **Maestro CLI** `mobile-dev-inc/Maestro` | tag `cli-2.12.1` | Apache-2.0 · 16.5k★ · pushed 2026-11-19 | Text/`content-desc` selectors work without `testID`; flows are YAML and can be committed; runs natively on Windows (Java 17+) |
| **agent-device** `callstack/agent-device` | npm `agent-device@0.21.41` | MIT · 5.5k★ · pushed 2026-11-20 | Accessibility-tree snapshots, logcat/trace/network evidence, accessibility audit (ambiguous accessible name, added in commit `0b91864`), **exports strict Maestro YAML** |
| `mobile-next/mobile-mcp` | npm `1.0.18` | Apache-2.0 · 10.7k★ · SLSA provenance ✔ | Fallback only |

### Mandatory environment for Maestro
```powershell
$env:MAESTRO_CLI_NO_ANALYTICS = "true"     # analytics is ON by default
$env:MAESTRO_DISABLE_UPDATE_CHECK = "true"
```
Never run `maestro login`, never set `MAESTRO_CLOUD_API_KEY`. The MCP server bundled in the CLI exposes cloud tools (`run_on_cloud`, …) which stay unusable without credentials — that is the intended state.

### If mobile-mcp is ever used
```powershell
$env:MOBILEMCP_DISABLE_TELEMETRY = "1"     # PostHog + Scarf are ON by default
```
- Pin `@mobilenext/mobile-mcp@1.0.18`, never `@latest`.
- Do **not** run its `install` subcommand — it writes MCP config into every client it detects.
- Leave `MOBILEMCP_ALLOW_UNSAFE_URLS` unset.
- Treat its screenshot/coordinate fallback as a last resort: in this app, coordinates are guesses.

---

## Rejected, with reasons

| Candidate | Reason |
|---|---|
| `anthropics/skills` → `skill-creator` | `license: null` — no license file. Default copyright applies, so vendoring the text is a legal risk. Its eval pipeline also depends on Python scripts and paid model calls. |
| `mobile-dev-inc/maestro-mcp` (Python) | Repository **archived**; README says it is replaced by the implementation inside the Maestro CLI. |
| Android / Kotlin / Compose / Room skill packs | Wrong stack. KAWAL is Expo/React Native; `android/` is a prebuild template with no app Kotlin code. |
| Vision/OCR-only automation tools | Every action would be a coordinate guess, which this skill forbids. |
| `mobilewright` | Plausible future option (deterministic, Playwright-like), but license and activity were not verified in Stage 2, so it is not recommended yet. |

---

## Facts about this repo that shaped the choices

- **Zero `testID`** in the codebase, many `accessibilityLabel`s → selector strategy is label-first, and an unlabelled control is a finding.
- **Zero `useTranslation`** although i18next is configured → locale tests are expected to "do nothing"; that is a known limitation, not a new bug.
- **`resolveActiveTheme` is never called** → dark mode is inert.
- **Portrait-only manifest** → rotation is not a testable scenario; split-screen/foldable is the substitute.
- **`npm test` / `typecheck` results changed within the same day** (70/71 + 4 errors earlier, 82/82 + clean later) → this skill never quotes a stored baseline; it re-runs.

---

## Decisions recorded from the owner

- Maestro + agent-device approved as the two primary tools; `mobile-mcp` demoted to fallback.
- Stage 3 writes the skill **without installing anything**.
- On risky system conditions, the judgment call was delegated:
  - **Storage full** → excluded from routine runs (`OPSIONAL`, explicit approval, emulator only). Low signal, emulator-destructive.
  - **Upgrade with old data** → `DIBLOKIR`. A v3-schema baseline APK is required; a reinstall of the same build proves nothing and must never be reported as a migration pass.
