# DHIS2 Small Multiples

A DHIS2 dashboard plugin that renders a line visualization as a grid of *small multiples* — one panel per series, all sharing the same x-axis. Inspired by `facet_wrap` from ggplot2 (also called "panels" in Tableau and Excel).

## What it does

Pick any LINE visualization with multiple series and 3–12 periods on the x-axis, and the plugin re-lays it out as a faceted grid. Each panel highlights one series; the others can be shown as greyed reference lines or hidden entirely. Per-instance configuration (selected viz, grid shape, scale mode) is stored in the DHIS2 datastore so each plugin placement on a dashboard keeps its own settings.

![](resources/img/screenshot.png)


## Edit mode

A control panel at the top exposes:

- **Visualization** — dropdown of all line visualizations matching: `type=LINE`, 3–12 periods on the x-axis, ≥2 series (multiple data items or multiple org units).
- **Facet by** — which dimension to split panels on (data item or org unit, depending on the viz).
- **Rows / Cols** — grid shape (1–6 each, meaning maximum 36 panels total).
- **Free scales** — toggle. Off = all panels share one y-axis; on = each panel scales to its own data.
- **Other lines** — show non-focus series as greyed reference lines, or hide them.

## View mode

Controls are hidden; only the chart renders. Hovering a data point shows a tooltip with the series name, period, and value.

## Project layout

```
src/
  Plugin.jsx                    # entry; props { dashboardItemId, dashboardMode }
  components/
    EditPanel.jsx               # @dhis2/ui controls
    SmallMultiplesChart.jsx     # owns svgRef, drives drawGrid via useEffect + ResizeObserver
  hooks/
    useVisualizations.js        # filtered LINE viz list
    useAnalyticsData.js         # two-step viz-config + analytics fetch
    usePluginConfig.js          # read/write dataStore/small-multiples/config-{itemKey}
    useDatastoreNamespace.js
  utils/
    drawGrid.js                 # d3 small-multiples renderer
    periodUtils.js              # period label formatting
```

## Datastore

- Namespace: `small-multiples` (registered in `d2.config.js`).
- Per-instance key: `config-{dashboardItemId}`.
- Shape: `{ selectedVizId, facetDimension, rows, cols, scaleMode, otherLinesMode }`.

## Scripts

```
yarn install
yarn start    # standalone dev server (plugin renders with edit controls in dev mode)
yarn build    # produces .zip in build/ for upload via App Management
yarn deploy   # deploy to a configured DHIS2 instance
```

## Stack

- `@dhis2/app-runtime` — `useDataQuery`, `useDataEngine`
- `@dhis2/ui` — all form controls (`SingleSelectField`, `Input`, `Switch`)
- `d3` v7 — chart rendering
- `react` 18, `react-dom` 18
- `@dhis2/cli-app-scripts` — build & dev server

## License

BSD-3-Clause
