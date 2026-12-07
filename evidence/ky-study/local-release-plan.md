# Local candidate release plan

The 8,000-token Ky run produces a usable bundle with incomplete static import coverage. The CLI text shows an omission count, JSON lists omitted files without their importers, and the dashboard omits compile omission details. A developer needs to know which retained files import an omitted file and why.

Derive omitted dependency edges from resolved local imports of selected files and the existing omission reasons. Share the same result through CLI JSON and MCP, print the edges on CLI stderr, and add escaped rows to the dashboard. Keep bundle bytes, ranking and benchmark relevance accounting intact. Observed edges cover indexed local imports only. Release as SemVer `0.1.1-rc.1`, a prerelease of the next patch after the existing `v0.1.0` tag. Source and installed MCP version should come from package metadata.

Verify with focused tests, the exported tarball in a fresh consumer, exact CLI/MCP parity at both Ky budgets, dashboard inspection and the original fixture digest. Keep the existing public artifact and competition links available until publication is approved.
