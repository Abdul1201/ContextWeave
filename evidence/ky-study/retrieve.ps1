param([Parameter(Mandatory)][string]$WorkDirectory)

$ErrorActionPreference = 'Stop'
$work = (New-Item -ItemType Directory -Path $WorkDirectory).FullName
$snapshot = Join-Path $work 'snapshot'
& git clone --depth 1 --branch v1.7.5 https://github.com/sindresorhus/ky.git $snapshot
if ($LASTEXITCODE -ne 0 -or (git -C $snapshot rev-parse HEAD) -ne 'f9a9f3889752d033f06335868fc44877fca04953') {
  throw 'Ky snapshot mismatch'
}
& node (Join-Path $PSScriptRoot 'retrieve.mjs') $snapshot (Join-Path $work 'retrieval')
exit $LASTEXITCODE
