export interface DashboardSymbol {
  name: string;
  kind: string;
  signature: string;
  path: string;
  startLine: number;
}

export interface DashboardReuseCandidate {
  explanation: string;
  symbols: Array<Pick<DashboardSymbol, "name" | "signature" | "path" | "startLine">>;
}

export interface DashboardData {
  repositoryName: string;
  task: string;
  budget: number;
  indexedFileCount: number;
  symbols: DashboardSymbol[];
  reuseCandidates: DashboardReuseCandidate[];
  compilation: {
    status: string;
    inputTokenEstimate: number;
    outputTokenEstimate: number | null;
    reductionPercentage: number | null;
    selectedFiles: Array<{ path: string; roles: string[] }>;
  };
  route: {
    status: string;
    modelId?: string;
    provider?: string;
    explanation: string;
  };
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function number(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function tableRow(cells: string[], filterValue: string): string {
  const safeFilter = escapeHtml(filterValue.toLowerCase());
  return `<tr data-filter="${safeFilter}">${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`;
}

/** Render a standalone evidence report. It accepts metadata only and never embeds source or bundles. */
export function renderDashboard(data: DashboardData): string {
  const symbolRows = data.symbols.map((symbol) => tableRow(
    [symbol.name, symbol.kind, symbol.signature, `${symbol.path}:${symbol.startLine}`],
    `${symbol.name} ${symbol.kind} ${symbol.signature} ${symbol.path}`,
  )).join("\n");
  const reuseRows = data.reuseCandidates.flatMap((candidate) => candidate.symbols.map((symbol) => tableRow(
    [symbol.name, symbol.signature, `${symbol.path}:${symbol.startLine}`, candidate.explanation],
    `${symbol.name} ${symbol.signature} ${symbol.path} ${candidate.explanation}`,
  ))).join("\n");
  const selectedRows = data.compilation.selectedFiles.map((file) => tableRow(
    [file.path, file.roles.join(", ")],
    `${file.path} ${file.roles.join(" ")}`,
  )).join("\n");
  const selectedModel = data.route.modelId
    ? `${data.route.modelId}${data.route.provider ? ` (${data.route.provider})` : ""}`
    : "No model selected";
  const outputTokens = data.compilation.outputTokenEstimate === null ? "Unavailable" : number(data.compilation.outputTokenEstimate);
  const reduction = data.compilation.reductionPercentage === null ? "n/a" : `${data.compilation.reductionPercentage.toFixed(2)}%`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>ContextWeave Dashboard — ${escapeHtml(data.repositoryName)}</title>
  <style>
    :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: #15243b; background: #f3f6fb; font-synthesis: none; }
    * { box-sizing: border-box; }
    body { margin: 0; }
    header { padding: 2rem clamp(1rem, 5vw, 4rem); color: #f8fbff; background: linear-gradient(115deg, #102845, #155d73); }
    header p { margin: .45rem 0 0; color: #d3e7f2; }
    main { width: min(1180px, calc(100% - 2rem)); margin: 1.6rem auto 4rem; }
    h1, h2, h3 { line-height: 1.2; }
    h1 { margin: 0; font-size: clamp(1.6rem, 4vw, 2.35rem); letter-spacing: -.035em; }
    h2 { margin: 0 0 1rem; font-size: 1.2rem; }
    section, .metric { border: 1px solid #dce4ef; border-radius: 14px; background: #fff; box-shadow: 0 7px 22px #1c35500a; }
    section { margin-top: 1rem; padding: 1.25rem; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: .8rem; }
    .metric { padding: 1rem; }
    .metric span { display: block; color: #52657d; font-size: .82rem; }
    .metric strong { display: block; margin-top: .35rem; font-size: 1.5rem; font-variant-numeric: tabular-nums; }
    .context, .route { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1rem; }
    .context p, .route p { margin: .35rem 0; overflow-wrap: anywhere; }
    .status { display: inline-block; border-radius: 999px; padding: .25rem .65rem; background: #e5f3ee; color: #176749; font-size: .83rem; font-weight: 700; }
    label { display: block; margin: 0 0 .4rem; font-weight: 650; }
    input { width: min(100%, 34rem); min-height: 44px; padding: .65rem .75rem; border: 1px solid #9eafc3; border-radius: 8px; color: inherit; font: inherit; }
    input:focus-visible { outline: 3px solid #0d77a2; outline-offset: 2px; }
    .table-wrap { overflow-x: auto; margin-top: .8rem; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    caption { padding: .55rem 0; color: #52657d; text-align: left; }
    th, td { padding: .65rem .55rem; border-bottom: 1px solid #e4eaf2; vertical-align: top; }
    th { color: #52657d; font-size: .78rem; letter-spacing: .04em; text-transform: uppercase; }
    td { overflow-wrap: anywhere; }
    .muted { color: #52657d; }
    footer { padding: 1rem; color: #52657d; text-align: center; font-size: .85rem; }
    @media (max-width: 640px) { header { padding: 1.4rem 1rem; } section { padding: 1rem; } th, td { padding: .55rem .4rem; } }
  </style>
</head>
<body>
  <header>
    <h1>ContextWeave Dashboard</h1>
    <p>Local evidence for <strong>${escapeHtml(data.repositoryName)}</strong></p>
  </header>
  <main>
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading">Overview</h2>
      <div class="metrics">
        <div class="metric"><span>Indexed files</span><strong>${number(data.indexedFileCount)}</strong></div>
        <div class="metric"><span>AST symbols</span><strong>${number(data.symbols.length)}</strong></div>
        <div class="metric"><span>Reuse candidate groups</span><strong>${number(data.reuseCandidates.length)}</strong></div>
        <div class="metric"><span>Context reduction</span><strong>${reduction}</strong></div>
      </div>
    </section>
    <section aria-labelledby="compile-heading">
      <h2 id="compile-heading">Context compilation</h2>
      <div class="context">
        <div><p><span class="muted">Task</span></p><p>${escapeHtml(data.task)}</p><p><span class="muted">Budget</span> ${number(data.budget)} tokens</p></div>
        <div><p><span class="muted">Status</span></p><p><span class="status">${escapeHtml(data.compilation.status)}</span></p><p><span class="muted">Eligible baseline</span> ${number(data.compilation.inputTokenEstimate)} tokens</p><p><span class="muted">Selected bundle</span> ${outputTokens} tokens</p></div>
      </div>
      <div class="table-wrap"><table><caption>Selected files and evidence roles; source contents are not included.</caption><thead><tr><th scope="col">Path</th><th scope="col">Role</th></tr></thead><tbody>${selectedRows || "<tr><td colspan=\"2\" class=\"muted\">No selected files.</td></tr>"}</tbody></table></div>
    </section>
    <section aria-labelledby="route-heading">
      <h2 id="route-heading">Example route recommendation</h2>
      <div class="route"><div><p><span class="muted">Status</span> ${escapeHtml(data.route.status)}</p><p><span class="muted">Sample profile</span> ${escapeHtml(selectedModel)}</p></div><p>${escapeHtml(data.route.explanation)}</p></div>
      <p class="muted">Illustrative local recommendation from the checked-in example catalog. No provider is contacted.</p>
    </section>
    <section aria-labelledby="symbols-heading">
      <h2 id="symbols-heading">AST symbols</h2>
      <label for="evidence-filter">Filter symbols and reuse evidence</label>
      <input id="evidence-filter" type="search" autocomplete="off" placeholder="Search names, signatures, or paths">
      <div class="table-wrap"><table><caption>Declarations indexed from supported JavaScript and TypeScript files.</caption><thead><tr><th scope="col">Name</th><th scope="col">Kind</th><th scope="col">Signature</th><th scope="col">Location</th></tr></thead><tbody>${symbolRows || "<tr><td colspan=\"4\" class=\"muted\">No symbols were indexed.</td></tr>"}</tbody></table></div>
    </section>
    <section aria-labelledby="reuse-heading">
      <h2 id="reuse-heading">Reuse evidence</h2>
      <p class="muted">Exact normalized AST matches are review candidates, not claims of behavioral equivalence.</p>
      <div class="table-wrap"><table><caption>Declarations grouped by identical normalized syntax.</caption><thead><tr><th scope="col">Name</th><th scope="col">Signature</th><th scope="col">Location</th><th scope="col">Evidence</th></tr></thead><tbody>${reuseRows || "<tr><td colspan=\"4\" class=\"muted\">No reuse candidates found.</td></tr>"}</tbody></table></div>
    </section>
  </main>
  <footer>Generated locally by ContextWeave. This report contains metadata and evidence, not source bodies.</footer>
  <script>
    const filter = document.getElementById("evidence-filter");
    filter.addEventListener("input", () => {
      const query = filter.value.trim().toLowerCase();
      document.querySelectorAll("[data-filter]").forEach((row) => {
        row.hidden = !row.dataset.filter.includes(query);
      });
    });
  </script>
</body>
</html>
`;
}
