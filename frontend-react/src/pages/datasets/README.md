# DataForge Dataset Ingestion & Profiler Module (`frontend-react/src/pages/datasets/`)

Obsidian HUD dataset ingestion, automated schema profiling, quality distribution analytics, and tabular matrix preview UI for the DataForge React frontend.

## Files & Components

| File | Responsibility |
| --- | --- |
| `DatasetsPage.jsx` | Top-level module orchestrator. Integrates `UploadDropzone`, `DatasetSearchBar`, `DatasetCatalogList`, `ColumnProfilerTable`, and `PreviewRowsTable`. Manages ingestion, active inspection, search filtering, deletion, and graceful fallback to benchmark datasets when offline or unauthenticated. |
| `datasetService.js` | API client service helpers (`listDatasets`, `getDatasetById`, `uploadDataset`, `deleteDataset`) built on top of `apiRequest` from `../../api/client.js`. Handles `FormData` payload creation and query parameter serialization. |
| `mockDatasets.js` | Built-in fallback benchmark metadata (`FALLBACK_BENCHMARK_DATASET` for Customer Churn Benchmark with 280 rows and 6 features, plus Credit Default Risk Baseline) ensuring full evaluation and interactivity even without an active backend or unauthenticated session. |
| `UploadDropzone.jsx` | Drag-and-drop file ingestion zone supporting `.csv` (RFC 4180 standard) and `.json` tabular files. Features drag state visual cues, file size calculation and display, custom dataset name input, optional target column selection, and error/success banners. |
| `DatasetSearchBar.jsx` | Real-time filter and search control with debounced/instant name filtering, clear query button, index count telemetry, and catalog reload button with spin animation. |
| `DatasetCatalogList.jsx` | Responsive catalog grid rendering dataset cards with name, row count and feature count badges, filename and file size, target column badge, date stamp, 1-click "Inspect" trigger, and two-step confirmation "Delete" action. |
| `ColumnProfilerTable.jsx` | Statistical schema profiler table displaying column names, inferred types (`numeric`, `categorical`, `datetime`), missing value counts with visual percentage progress bars, unique value cardinalities, min/max bounds, mean ± std, and calculated/approximated IQR outlier bounds. |
| `PreviewRowsTable.jsx` | Horizontally-scrollable sticky tabular preview component displaying the sample 20-row raw data slice with row index counter, null-value badges, and typed numeric formatting. |
| `datasets.css` | Dark Obsidian HUD stylesheet consuming design tokens and CSS variables from `../../index.css` (`--bg-obsidian`, `--bg-surface`, `--bg-elevated`, `--accent-emerald`, `--accent-cyan`, `--accent-rose`, `--accent-amber`). |

## API Endpoints Used

- `GET /api/datasets?page=1&limit=20&search=` — Paginated listing of datasets with metadata and summary profiles.
- `GET /api/datasets/:id?rows=20&offset=0` — Single dataset inspection with detailed column profiles and sample raw matrix preview slice.
- `POST /api/datasets/upload` — Multipart/form-data upload endpoint parsing CSV / JSON, inferring column data types, generating summary statistics, and persisting to MongoDB.
- `DELETE /api/datasets/:id` — Delete a dataset by ID.

## Verification

Verified with `npm run build` inside `frontend-react/` with zero compile and build errors.
