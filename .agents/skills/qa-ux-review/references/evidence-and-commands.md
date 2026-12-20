# Evidence & Commands

Copy-pasteable, Windows/PowerShell specific. Several of these fail silently if you use the "obvious" version, so the quirks are called out inline.

```powershell
$ADB = "D:\Android\Sdk\platform-tools\adb.exe"
$PKG = "com.syukron.academicplanner"
$EVID = "$env:TEMP\kawal-qa"      # keep evidence OUT of the repo
New-Item -ItemType Directory -Force -Path $EVID | Out-Null
```

---

## 1. Device sanity

```powershell
& $ADB devices -l
& $ADB shell getprop ro.build.version.sdk
& $ADB shell wm size
& $ADB shell wm density
& $ADB shell dumpsys package $PKG | Select-String "versionName|versionCode|firstInstallTime|lastUpdateTime"
```

Record the build identity in the report. A bug report without `versionCode` is not reproducible.

---

## 2. Logcat (the single most useful tool here)

```powershell
# clear right before the scenario
& $ADB logcat -c

# ... run the scenario ...

# fatal + runtime only (quote the filter, PowerShell will otherwise mangle the asterisks)
& $ADB logcat -d "AndroidRuntime:E" "*:S"

# everything from this app only
$pid = (& $ADB shell pidof $PKG).Trim()
& $ADB logcat -d --pid=$pid

# save a slice for the report
& $ADB logcat -d -v time | Out-File "$EVID\logcat.txt" -Encoding utf8
```

**Why this matters for KAWAL:** a native crash in the New Architecture often never shows a JS error. If the screen just vanishes, logcat is the only witness.

High-signal patterns to search:

```powershell
& $ADB logcat -d | Select-String -Pattern "FATAL EXCEPTION|AndroidRuntime|ANR in|SQLiteException|expo-sqlite|ReactNativeJS|Unable to open database"
```

`Unable to open database` / init errors are especially important: the app **falls back to mock data silently** when the DB fails to open. A populated screen may be a lie.

---

## 3. Screenshots and video (binary-safe)

```powershell
# WRONG on PowerShell — corrupts the PNG:
#   adb exec-out screencap -p > shot.png

# RIGHT (option A): let adb write on device, then pull
& $ADB shell screencap -p /sdcard/qa-shot.png
& $ADB pull /sdcard/qa-shot.png "$EVID\step-01.png"

# RIGHT (option B): force cmd.exe to do the redirect
cmd /c "`"$ADB`" exec-out screencap -p > `"$EVID\step-01.png`""
```

Video (default cap ~3 minutes):
```powershell
& $ADB shell screenrecord --time-limit 180 /sdcard/qa-repro.mp4
& $ADB pull /sdcard/qa-repro.mp4 "$EVID\qa-repro.mp4"
```

Name files `NN-step-name.png` so the sequence reads as the repro.

---

## 4. Reproducible monkey test

```powershell
& $ADB logcat -c
& $ADB shell monkey -p $PKG -s 42 --throttle 100 -v 300
```

- `-s 42` is the **seed**. Record it in the report; the same seed replays the same pseudo-random walk. Without the seed, the run is unreproducible and therefore worthless.
- `--throttle 100` = 100 ms between events (a human-ish rate).
- By default monkey **stops at the first crash**. That is what you want for a bug report: you get the seed, the event count, and the stack.
- For a broad state-sweep rather than a crash hunt, add `--ignore-crashes --ignore-timeouts`, but then you must also collect which events failed.

Keep Back/Home out of the random mix when you are hunting layout/state bugs, then test Back deliberately (see X-02/X-03 in the matrix):

```powershell
& $ADB shell monkey -p $PKG -s 42 --throttle 100 --pct-syskeys 0 -v 300
```

**Do not** paste the monkey output as evidence of quality. Monkey finds crashes, not correctness. A clean monkey run means "no crash in 300 random taps", nothing more.

---

## 5. ANR and jank

```powershell
# last ANR recorded by the system
& $ADB shell dumpsys activity lastanr

# ANR in current logs
& $ADB logcat -d | Select-String -Pattern "ANR in|Input dispatching timed out"

# frame stats after a scroll/animation
& $ADB shell dumpsys gfxinfo $PKG framestats

# memory after repeated navigation
& $ADB shell dumpsys meminfo $PKG
```

`/data/anr/traces.txt` is not readable without root on modern Android — use `dumpsys activity lastanr` instead of chasing the file.

---

## 6. Static checks

```powershell
cd android
.\gradlew.bat lintDebug        # report: android\app\build\reports\lint-results-debug.html
cd ..

npm run typecheck
npm test
```

Treat lint output as findings **for this app's rules**, not as a generic to-do list: a lint warning that contradicts `design-refs/` is not automatically a defect. Report the count and the ones that touch user-visible behaviour or crashes.

---

## 7. StrictMode

Not enabled. Turning it on is a **code change** and needs approval. Propose it as a dev-only wrapper around the root layout, then remove it before shipping:

```diff
// usulan, BELUM diterapkan — Dev-only. Jangan pernah ikut ke build rilis.
- export default function RootLayout() { ... }
+ function RootLayoutInner() { ... }
+
+ export default function RootLayout() {
+   if (!__DEV__) return <RootLayoutInner />;
+   // React StrictMode: memunculkan double-render & effect ganda saat development
+   const { StrictMode } = require('react');
+   return <StrictMode><RootLayoutInner /></StrictMode>;
+ }
```

When approved, StrictMode surfaces double-render, double-invoked effects, and leaked listeners — relevant because this app uses several sheets and event listeners. If the owner says no, record "StrictMode tidak diuji".

---

## 8. Tool runs

```powershell
$env:MAESTRO_CLI_NO_ANALYTICS = "true"
$env:MAESTRO_DISABLE_UPDATE_CHECK = "true"
maestro test e2e\smoke\add-task.yaml
maestro test --include-tags=regression e2e\
```

```powershell
# sintaks final: ikuti `agent-device help` (CLI belum terpasang saat skill ini ditulis)
agent-device doctor
agent-device open $PKG
agent-device snapshot -i
agent-device screenshot "$EVID\dev-01.png"
agent-device close
```

`agent-device` refs expire after every UI change — re-snapshot rather than reusing a stale ref.

---

## 9. Proving a claim (no "seharusnya lulus")

| Claim | Required evidence | Not sufficient |
|---|---|---|
| "Bug ini sudah diperbaiki" | Same scenario re-run on a fresh build, with screenshot + logcat | Reading the diff |
| "Tidak ada crash" | Clean logcat after the scenario + the scenario's last screenshot | A successful build |
| "Data tersimpan" | Kill process → relaunch → data still visible | The row appearing before reload |
| "Migrasi aman" | **Tidak bisa diklaim hari ini** — needs a v3 baseline APK | Reinstall over the same build |
| "Layar ini sesuai desain" | Side-by-side with `design-refs/`, differences listed one by one | "Mirip" |
| "Semua skenario lulus" | Count of rows run, per-row verdict, list of blocked rows | The word "lulus" alone |

If you cannot produce the evidence, the status is **BLOCKED**, not PASS.
