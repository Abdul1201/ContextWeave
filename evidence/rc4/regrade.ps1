param([Parameter(Mandatory)][string]$Source, [string]$Dependencies)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$false
$Source=(Resolve-Path $Source).Path
if ((git -C $Source rev-parse HEAD) -ne '475241abcb055eb5223d51d26fec37df35a36a8b') { throw 'Unexpected source revision' }
$out=Join-Path ([IO.Path]::GetTempPath()) ('cw-rc4-grade-'+[guid]::NewGuid())
foreach($arm in 'a','b','c','d'){
 $checkout=Join-Path $out $arm
 git clone -q --no-hardlinks $Source $checkout
 if($LASTEXITCODE){throw 'Clone failed'}
 $patch="$PSScriptRoot/$arm.patch"
 git -C $checkout apply --check $patch
 if($LASTEXITCODE){"$arm apply=failed acceptance=not-run regression=not-run";continue}
 git -C $checkout apply $patch
 if($LASTEXITCODE){throw 'Apply failed after check'}
 node "$PSScriptRoot/accept.mjs" $checkout
 $accept=$LASTEXITCODE
 Push-Location $checkout
 try{
   if($Dependencies){New-Item -ItemType Junction -Path node_modules -Target $Dependencies|Out-Null}
   else{npm install --ignore-scripts --no-audit --no-fund;if($LASTEXITCODE){throw 'Dependency install failed'}}
   npm test
   "$arm apply=0 acceptance=$accept regression=$LASTEXITCODE"
 }finally{Pop-Location}
}
