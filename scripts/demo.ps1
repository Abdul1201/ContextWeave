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

& $npmCommand run benchmark
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave benchmark demo failed with exit code $LASTEXITCODE."
}
$benchmarkReport = Get-Content "benchmarks/results/contextweave-fixture.json" -Raw | ConvertFrom-Json
foreach ($benchmarkCase in $benchmarkReport.cases) {
  Write-Output "Benchmark task: $($benchmarkCase.task)"
  foreach ($measurement in $benchmarkCase.measurements) {
    $retention = if ($null -eq $measurement.requiredContext.retentionPercentage) { "n/a" } else { "$($measurement.requiredContext.retentionPercentage)%" }
    $outputTokens = if ($null -eq $measurement.outputTokens) { "unavailable" } else { $measurement.outputTokens }
    Write-Output "  $($measurement.strategy): $outputTokens output tokens, $($measurement.latency.medianMs) ms median, $retention required context, $($measurement.omittedFiles.Count) omission(s)"
    foreach ($omission in $measurement.omittedFiles) {
      Write-Output "    omitted $($omission.path): $($omission.reason)"
    }
  }
}

& node dist/cli/index.js compile examples/fixture --task "pLimit concurrency" --budget 10000 | Select-String -Pattern "^ContextWeave compile ready|^Token budget:|^Included files|^- third-party/|^Included [0-9]+ file"
if ($LASTEXITCODE -ne 0) {
  throw "ContextWeave dependency demo failed with exit code $LASTEXITCODE."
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
