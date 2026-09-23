# Statistical regression checks

Run `npm run check` from the repository root with Node 20+ and Python 3. There are no npm dependencies to install, and the website still runs as static files.

## Automated coverage

- **Numerical contracts:** Welch confidence intervals and p-values use the same t distribution; small, missing and constant samples fail safely; reference t critical values cover degrees of freedom 1, 4, 10 and 1000.
- **Survival inputs:** restored rulers are censored at the first removal in first-reign mode; continuous post-accession follow-up remains unchanged; observed deaths and missing-death censoring remain distinct.
- **RMST:** a common interval is required for comparison; no integration before first entry, across unsupported risk-set gaps, or beyond final follow-up; later starts condition on survival at that start.
- **Competing risks:** all three causes sum to total mortality at each event time, and unknown-cause deaths appear in both chart facets, the legend and the data table.
- **Rendering contracts:** lightweight DOM tests cover unsupported RMST, first-reign versus continuous wording, empty selections and unavailable Welch inference. The DOM helper is not a layout/browser emulator.
- **Portability:** validators execute with a working directory outside the checkout and use the configured Node executable.

## Browser QA inventory

Use `python tools/devserver.py 4190`, then open the local site in Chromium. These manual checks complement the dependency-free tests; they are not executed by `npm run check`.

| Flow | Action | Expected evidence |
|---|---|---|
| Competing-risk modes | Switch age → years since accession → age | Three curves per facet, including dashed unknown-cause series; six data-table rows when both groups are available |
| First-reign mode | Toggle first-removal censoring off and back on | Note switches between continuous post-accession follow-up and first-reign censoring; charts redraw without errors |
| Cox mode | Switch age → years since accession → age | Reign-mode model summary explicitly states first-removal censoring and exclusion of restoration |
| Unsupported RMST | Select founders and age scale | Shared 15–70-year comparison is withheld rather than showing unequal-window values |
| Empty selection | Set an accession-year range outside the dataset | Empty-state messages, no uncaught error; resetting filters restores charts |
| Sparse box plot | Narrow filters to very small groups | Unavailable Welch inference is stated, no null dereference |
| Theme and size | Desktop 1440px; mobile 375px; light and dark | New curve/legend readable; common-window warning wraps; no document-wide horizontal overflow |
| Adjacent pages | Open timeline, map, place and about | Navigation and data modules still load after adding explicit ESM package metadata |

These checks do not certify the historical sources, every statistical assumption, or all existing interface behavior.
