param(
  [Parameter(Mandatory)][string]$WorkDirectory,
  [string]$Npm = 'npm.cmd'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$node = (Get-Command node).Source
$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = '1'
$work = (New-Item -ItemType Directory -Path $WorkDirectory).FullName
$revision = 'f9a9f3889752d033f06335868fc44877fca04953'
$snapshot = Join-Path $work 'baseline'
& git clone --depth 1 --branch v1.7.5 https://github.com/sindresorhus/ky.git $snapshot
if ($LASTEXITCODE -ne 0 -or (git -C $snapshot rev-parse HEAD) -ne $revision) { throw 'Ky snapshot mismatch' }

function Invoke-RecordedCheck($Name, $Executable, $Arguments) {
  $log = Join-Path $work "$name.log"
  & $Executable @Arguments *> $log
  [pscustomobject]@{ Check = $Name; Exit = $LASTEXITCODE; Log = $log }
}

$results = @()
Push-Location $snapshot
try {
  & $Npm install --ignore-scripts --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'Ky dependency installation failed' }
  $testFiles = @(Get-ChildItem test -File -Filter '*.ts' | Where-Object Name -ne 'browser.ts' | ForEach-Object { 'test/' + $_.Name })
} finally {
  Pop-Location
}

foreach ($arm in @('baseline', 'a', 'b')) {
  $checkout = $snapshot
  if ($arm -ne 'baseline') {
    $checkout = Join-Path $work $arm
    & git clone --no-hardlinks --branch v1.7.5 $snapshot $checkout
    if ($LASTEXITCODE -ne 0) { throw "Clone failed for $arm" }
    & git -C $checkout apply --unidiff-zero (Join-Path $PSScriptRoot "$arm.patch")
    if ($LASTEXITCODE -ne 0) { throw "Patch failed to apply for $arm" }
    New-Item -ItemType Junction -Path (Join-Path $checkout 'node_modules') -Target (Join-Path $snapshot 'node_modules') | Out-Null
  }
  Push-Location $root
  try {
    foreach ($suite in @('acceptance', 'regression')) {
      $results += Invoke-RecordedCheck "$arm-$suite" $node @('--import', 'tsx', (Join-Path $PSScriptRoot 'grade.mjs'), $checkout, $suite)
    }
  } finally {
    Pop-Location
  }
  Push-Location $checkout
  try {
    $build = Invoke-RecordedCheck "$arm-build" $Npm @('run', 'build')
    $results += $build
    if ($build.Exit -eq 0) {
      $results += Invoke-RecordedCheck "$arm-ava" (Join-Path $checkout 'node_modules/.bin/ava.cmd') (@('--serial') + $testFiles)
    }
  } finally {
    Pop-Location
  }
}
$results | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $work 'results.json') -Encoding utf8
$results | Format-Table -AutoSize
