# Build rilis KAWAL: 3 APK (universal, arm64-v8a, armeabi-v7a) + AAB untuk Play Store.
# Pakai:  powershell -File scripts\build-release.ps1 [-Aab] [-LocalDebugSigning]
# Hasil disalin ke release-out\ (di-ignore git) dengan nama siap unggah ke GitHub Release.
param(
  [switch]$Aab,
  [switch]$LocalDebugSigning  # hanya uji lokal; JANGAN diunggah ke publik
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root 'android')

$gradleArgs = @('-PreactNativeArchitectures=armeabi-v7a,arm64-v8a')
if ($LocalDebugSigning) { $gradleArgs += '-PkawalAllowDebugSigning=true' }

$tasks = @('assembleRelease')
if ($Aab) { $tasks += 'bundleRelease' }

& .\gradlew.bat @tasks @gradleArgs
if ($LASTEXITCODE -ne 0) { throw "Gradle gagal (exit $LASTEXITCODE)" }

$version = (Get-Content (Join-Path $root 'app.config.ts') | Select-String "version: '([^']+)'").Matches[0].Groups[1].Value
$out = Join-Path $root 'release-out'
New-Item -ItemType Directory -Force $out | Out-Null

$apkDir = Join-Path $root 'android\app\build\outputs\apk\release'
$map = @{
  'universal'    = 'universal'
  'arm64-v8a'    = 'kuat-arm64'
  'armeabi-v7a'  = 'ringan-armv7'
}
foreach ($abi in $map.Keys) {
  $src = Get-ChildItem $apkDir -Filter "*-$abi-release*.apk" | Select-Object -First 1
  if (-not $src) { Write-Warning "APK $abi tidak ditemukan di $apkDir"; continue }
  $dst = Join-Path $out ("KAWAL-v$version-" + $map[$abi] + '.apk')
  Copy-Item $src.FullName $dst -Force
  '{0,-34} {1,6:N1} MB' -f (Split-Path $dst -Leaf), ((Get-Item $dst).Length / 1MB)
}
if ($Aab) {
  $bundle = Join-Path $root 'android\app\build\outputs\bundle\release\app-release.aab'
  Copy-Item $bundle (Join-Path $out "KAWAL-v$version.aab") -Force
}
if ($LocalDebugSigning) { Write-Warning 'APK ini ditandatangani debug keystore. Hanya untuk uji lokal.' }
