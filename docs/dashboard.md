# ContextWeave standalone dashboard

## Generate a report

```powershell
node dist/cli/index.js dashboard examples/fixture `
  --task "formatTitle normalizeTitle" --budget 10000 `
  --models examples/models.json --task-kind edit `
  --reasoning-effort medium --output-tokens 1000 `
  --out ..\ContextWeave-report.html
```

The report combines Tree-sitter symbol metadata, exact reuse evidence, compile token totals and selected paths, and a model recommendation from the catalog you supplied. The example catalog is illustrative; its model windows and ordinal ranks are not current provider specifications or prices.

## What the report contains

- Index size and AST declaration count.
- Reuse candidate declarations and source locations, with the independent-review reminder.
- Compile status, eligible-context baseline, selected bundle token estimate, reduction, and selected paths/roles.
- Route recommendation or no-route explanation for the compiled context plus output reserve.
- A labeled search field that filters symbol and reuse rows.

The report does not include source bodies, compiled bundles, internal AST fingerprints, credentials, or raw model catalog content. Repository-derived strings are HTML-escaped and rendered as text. The page uses inline CSS and a small local filter script, with no external fonts, assets, libraries, or service.

## Output behavior

`--out` is required. Its parent directory must already exist. The resolved output file must be outside the analyzed repository, and ContextWeave creates it exclusively so an existing report is never overwritten. To replace a report, choose a new output path or remove the old artifact yourself.
