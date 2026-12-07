# RC3 installed retrieval mode demo

The published tarball was built from the compiler and package source at b12323130bae2769b7a127068bb3fa17378a51cf. Analyze the src directory of that exact checkout with query compileContext and a ceiling of 8,000 tokens. The encoding is cl100k_base.

| Mode | Outcome |
|---|---|
| Aggressive | Emits 7,453 estimated input tokens and reports omissions. This is a 71.74% reduction relative to the 26,370-token eligible baseline. |
| Retention | Needs 10,462 estimated tokens for the full available static expansion and returns a budget conflict at 8,000. No bundle is emitted. |

A flat per-input-token rate would give the same percentage reduction in estimated input cost for the aggressive result.

```powershell
git clone https://github.com/Abdul1201/ContextWeave.git
git -C ContextWeave checkout --detach b12323130bae2769b7a127068bb3fa17378a51cf
$source = (Resolve-Path ContextWeave).Path
New-Item -ItemType Directory consumer
Push-Location consumer
npm init -y
npm install https://github.com/Abdul1201/ContextWeave/releases/download/v0.1.1-rc.3/contextweave-0.1.1-rc.3.tgz
$cw = './node_modules/.bin/contextweave.cmd'
foreach ($mode in 'aggressive','retention') {
    & $cw compile "$source/src" --task compileContext --budget 8000 --mode $mode --json
    & $cw dashboard "$source/src" --task compileContext --budget 8000 --mode $mode --models "$source/examples/models.json" --task-kind edit --reasoning-effort medium --output-tokens 1000 --out "$mode.html"
}
Pop-Location
```

Open the two HTML reports in consumer. The retention compile exit code is 3. Run the commands in a fresh parent directory so the output files do not already exist.
