$ErrorActionPreference = "Continue"

function Run-Step {
    param([string]$description, [scriptblock]$command)
    Write-Host ""
    Write-Host "=================================================="
    Write-Host "[STEP] $description"
    Write-Host "=================================================="
    & $command
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Command failed with exit code $LASTEXITCODE in step: $description"
        exit $LASTEXITCODE
    }
}

Set-Location "d:\vkaxfyfimlgs\My Library\project-apk-jadwal"
Write-Host "Starting distribution pipeline in $(Get-Location) at $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')..."

# 1. dev Commit
Run-Step "1. Checkout dev and commit docs & ui tests from temp/refactor-wip" {
    git checkout dev
    git checkout temp/refactor-wip -- DESIGN.md AGENTS.md tests/ui.test.ts
    git commit -m "docs: add DESIGN.md and update AGENTS.md UI/UX standardization rules"
}

# 2. screen/courses
Run-Step "2. Distribute to screen/courses and merge to dev" {
    git checkout screen/courses
    git merge dev -m "sync: merge dev into screen/courses"
    git checkout temp/refactor-wip -- src/screens/courses/components/AddCourseSheet.tsx src/screens/courses/components/addCourseSheet.styles.ts
    git commit -m "feat(courses): refactor AddCourseSheet to Type 1 pure fullscreen modal with sticky footer"
    git checkout dev
    git merge screen/courses -m "Merge branch 'screen/courses' into dev"
}

# 3. screen/home
Run-Step "3. Distribute to screen/home and merge to dev" {
    git checkout screen/home
    git merge dev -m "sync: merge dev into screen/home"
    git checkout temp/refactor-wip -- src/screens/home/HomeScreen.tsx src/screens/home/home.styles.ts
    git commit -m "feat(home): add zero-indirection AddCourseSheet trigger and smart unified onboarding"
    git checkout dev
    git merge screen/home -m "Merge branch 'screen/home' into dev"
}

# 4. screen/tasks
Run-Step "4. Distribute to screen/tasks and merge to dev" {
    git checkout screen/tasks
    git merge dev -m "sync: merge dev into screen/tasks"
    git checkout temp/refactor-wip -- src/screens/tasks/TaskDetailModal.tsx src/screens/tasks/taskDetailModal.styles.ts
    git commit -m "feat(tasks): refactor TaskDetailModal to Type 2 thumb-friendly bottom sheet"
    git checkout dev
    git merge screen/tasks -m "Merge branch 'screen/tasks' into dev"
}

# 5. screen/calendar
Run-Step "5. Distribute to screen/calendar and merge to dev" {
    git checkout screen/calendar
    git merge dev -m "sync: merge dev into screen/calendar"
    git checkout temp/refactor-wip -- src/screens/calendar/CalendarScreen.tsx src/screens/calendar/calendar.styles.ts
    git commit -m "feat(calendar): style filter chips with 2px border and hard shadow and add tune BreakConfig button"
    git checkout dev
    git merge screen/calendar -m "Merge branch 'screen/calendar' into dev"
}

# 6. Sync screen/add
Run-Step "6. Sync screen/add with dev" {
    git checkout screen/add
    git merge dev -m "sync: merge dev into screen/add"
}

# 7. Final sync dev to all screen branches and verify tsc on each
Run-Step "7. Sync dev back to all screen branches" {
    git checkout screen/courses
    git merge dev -m "sync: finalize integration from dev"
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    git checkout screen/home
    git merge dev -m "sync: finalize integration from dev"
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    git checkout screen/tasks
    git merge dev -m "sync: finalize integration from dev"
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    git checkout screen/calendar
    git merge dev -m "sync: finalize integration from dev"
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    git checkout screen/add
    git merge dev -m "sync: finalize integration from dev"
    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    git checkout dev
}

# 8. Push all branches to origin
Run-Step "8. Push all branches to origin" {
    git push origin dev screen/courses screen/home screen/tasks screen/calendar screen/add
}

# 9. Cleanup & Active Branch
Run-Step "9. Cleanup temporary branch and scripts" {
    git branch -D temp/refactor-wip
    if (Test-Path "distribute_branches.ps1") {
        Remove-Item -Force "distribute_branches.ps1"
    }
    git checkout dev
}

# 10. Verification
Write-Host ""
Write-Host "=================================================="
Write-Host "[STEP 10] Running TypeScript check on dev..."
Write-Host "=================================================="
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) {
    Write-Error "TypeScript check failed!"
    exit $LASTEXITCODE
}
Write-Host "TypeScript check PASSED with 0 errors!"

Write-Host ""
Write-Host "=================================================="
Write-Host "[STEP 10] Running Test Suite on dev..."
Write-Host "=================================================="
npm test
if ($LASTEXITCODE -ne 0) {
    Write-Error "Test suite failed!"
    exit $LASTEXITCODE
}
Write-Host "Test suite PASSED!"

Write-Host ""
Write-Host "=================================================="
Write-Host "[STEP 10] Verifying DESIGN.md existence..."
Write-Host "=================================================="
if (!(Test-Path "DESIGN.md")) {
    Write-Error "DESIGN.md not found!"
    exit 1
}
Write-Host "DESIGN.md exists on disk!"

Write-Host ""
Write-Host "=================================================="
Write-Host "[STEP 10] Git status on dev:"
Write-Host "=================================================="
git status

Write-Host ""
Write-Host "=== PIPELINE COMPLETED SUCCESSFULLY ==="
