$ErrorActionPreference = "Stop"

$npmCommand = Get-Command npm -ErrorAction SilentlyContinue
if ($null -eq $npmCommand) {
  $npmCommand = "C:\Program Files\nodejs\npm.cmd"
}

& $npmCommand run build
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave build failed with exit code $LASTEXITCODE."
}

& node dist/cli/index.js index examples/fixture
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave index demo failed with exit code $LASTEXITCODE."
}

& node dist/cli/index.js reuse examples/fixture
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave reuse demo failed with exit code $LASTEXITCODE."
}

& node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave compile demo failed with exit code $LASTEXITCODE."
}

& node dist/cli/index.js compile examples/fixture --task formatTitle --budget 1 --json
if ($LASTEXITCODE -ne 3) {
  throw "ContextWeave expected budget-conflict exit code 3, received $LASTEXITCODE."
}

Write-Output "ContextWeave budget conflict confirmed with no bundle."
$global:LASTEXITCODE = 0
