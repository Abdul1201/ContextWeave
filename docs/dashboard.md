# ContextWeave standalone dashboard

## Generate a report

```powershell
node dist/cli/index.js dashboard examples/fixture `
  --task "formatTitle normalizeTitle" --budget 10000 `
  --models examples/models.json --task-kind edit `
  --reasoning-effort medium --output-tokens 1000 `
  --benchmark benchmarks/results/contextweave-fixture.json `
  --out ..\ContextWeave-report.html
```

The report combines Tree-sitter symbol metadata, exact and structural reuse evidence, compile token totals and selected paths, and a model recommendation from the catalog you supplied. Structural reuse rows show match type, score, signature compatibility evidence, and source locations. Search comparison count and truncation status are visible. The example catalog is illustrative; its model windows and ordinal ranks are not current provider specifications or prices.

## What the report contains

- Index size and AST declaration count.
- Exact and structural reuse candidate declarations with score, source locations, search completeness, and the independent-review reminder.
- Compile status, eligible-context baseline, selected bundle token estimate, reduction, and selected paths/roles.
- Omitted local dependencies, with the selected importer, omitted path, and reason for each observed edge.
- Route recommendation or no-route explanation for the compiled context plus output reserve.
- A labeled search field that filters symbol and reuse rows.

When supplied with `--benchmark <results.json>`, the dashboard renders baseline/task-only/expanded token counts, median local latency, required-context retention, missing required paths, omission reasons, and the stable reproducibility digest. The report is validated as ContextWeave schema version 2 and limited to 2 MB. Without a supplied report, the dashboard states that benchmark evidence was not provided rather than loading a fixture that may not match the analyzed repository.


The report does not include source bodies, compiled bundles, internal AST fingerprints, credentials, or raw model catalog content. Repository-derived strings are HTML-escaped and rendered as text. The page uses inline CSS and a small local filter script, with no external fonts, assets, libraries, or service.

## Output behavior

`--out` is required. Its parent directory must already exist. The resolved output file must be outside the analyzed repository, and ContextWeave creates it exclusively so an existing report is never overwritten. To replace a report, choose a new output path or remove the old artifact yourself.
