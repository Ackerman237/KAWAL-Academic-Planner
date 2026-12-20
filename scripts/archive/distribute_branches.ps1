# distribute_branches.ps1
# Automates R6: Distribusi Git Branch Otomatis per AGENTS.md

$ErrorActionPreference = "Stop"

Write-Host "=== 1. Distributing to screen/courses ==="
git checkout screen/courses
git checkout temp/refactor-wip -- src/screens/courses/components/AddCourseSheet.tsx src/screens/courses/components/addCourseSheet.styles.ts
git commit -m "feat(courses): refactor AddCourseSheet to Type 1 pure fullscreen modal with sticky footer"
git push origin screen/courses

Write-Host "=== 2. Distributing to screen/home ==="
git checkout screen/home
git checkout temp/refactor-wip -- src/screens/home/HomeScreen.tsx src/screens/home/home.styles.ts
git commit -m "feat(home): add zero-indirection AddCourseSheet trigger and smart unified onboarding"
git push origin screen/home

Write-Host "=== 3. Distributing to screen/tasks ==="
git checkout screen/tasks
git checkout temp/refactor-wip -- src/screens/tasks/TaskDetailModal.tsx src/screens/tasks/taskDetailModal.styles.ts
git commit -m "feat(tasks): refactor TaskDetailModal to Type 2 thumb-friendly bottom sheet"
git push origin screen/tasks

Write-Host "=== 4. Distributing to screen/calendar ==="
git checkout screen/calendar
git checkout temp/refactor-wip -- src/screens/calendar/CalendarScreen.tsx src/screens/calendar/calendar.styles.ts
git commit -m "feat(calendar): style filter chips with 2px border and hard shadow and add tune BreakConfig button"
git push origin screen/calendar

Write-Host "=== 5. Integrating into dev ==="
git checkout dev
git checkout temp/refactor-wip -- DESIGN.md AGENTS.md tests/ui.test.ts
git commit -m "docs: add DESIGN.md and update AGENTS.md UI/UX standardization rules"
git merge screen/courses -m "Merge branch 'screen/courses' into dev"
git merge screen/home -m "Merge branch 'screen/home' into dev"
git merge screen/tasks -m "Merge branch 'screen/tasks' into dev"
git merge screen/calendar -m "Merge branch 'screen/calendar' into dev"

Write-Host "=== 6. Verifying dev ==="
npx tsc --noEmit
npm test

Write-Host "=== 7. Pushing dev to origin ==="
git push origin dev

Write-Host "=== 8. Cleanup temp branch ==="
git branch -D temp/refactor-wip

Write-Host "=== 9. Final status ==="
git status
git branch -a

Write-Host "Git branch distribution completed successfully!"
