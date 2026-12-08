# DataForge Frontend (`frontend-react/`)

React 18 + Vite 5 + Three.js / R3F frontend for the DataForge Synthetic Data Studio and Workbench.

## Architecture & Routes

Routing is configured in [`src/App.jsx`](src/App.jsx) inside [`src/components/Layout.jsx`](src/components/Layout.jsx) (`studio-shell`):

| Route | Entry Component | Highlights |
| --- | --- | --- |
| `/` | [`Studio.jsx`](src/pages/Studio.jsx) | Synthetic Data Studio: [`StudioBookends.jsx`](src/pages/StudioBookends.jsx) distribution study video (`/engine/distribution-study.mp4`), 5-chapter Holdout Engine tour scrubbing Blender-authored `/engine/holdout-engine.glb` via [`EngineScene.jsx`](src/components/EngineScene.jsx) with `.webp` stills, and [`EvidenceRoom.jsx`](src/pages/EvidenceRoom.jsx) interactive Wasserstein shift console & 3D instrument drawer ([`SignatureDisplay.jsx`](src/components/SignatureDisplay.jsx) / [`SignatureScene.jsx`](src/components/SignatureScene.jsx)). |
| `/datasets` | [`DatasetsPage.jsx`](src/pages/datasets/DatasetsPage.jsx) | CSV/JSON ingestion, Sample Churn import (`POST /api/datasets/sample`), inline target-column switcher (`PATCH /api/datasets/:id`), catalog search, empirical IQR & categorical balance bars, and row slice previews ([module README](src/pages/datasets/README.md)). |
| `/inspection` | [`InspectionPage.jsx`](src/pages/workspace/InspectionPage.jsx) | Dataset schema audit & baseline comparison (`GET /api/datasets/:id/inspection`). |
| `/synthesizer` | [`SynthesizerPage.jsx`](src/pages/synthesizer/SynthesizerPage.jsx) | `copula`, `kde`, `smote`, `gaussian_jitter` synthesis & preview; [`Manifold3DViewer.jsx`](src/pages/synthesizer/Manifold3DViewer.jsx); [`DistributionReview.jsx`](src/pages/synthesizer/DistributionReview.jsx); per-column fidelity; and `knn`/`decision_tree` benchmarks (`1..5` splits). |
| `/runs` | [`RunsPage.jsx`](src/pages/workspace/RunsPage.jsx) | Paginated synthesis run history with starring (`PATCH /api/synthesis/jobs/:id`) and export links. |
| `/reports` | [`ReportsPage.jsx`](src/pages/workspace/ReportsPage.jsx) | Evaluation report archive, side-by-side comparison, recipe saving (`POST /api/evaluation/recipes`), and matched repeat benchmarks. |
| `/recipes` | [`RecipesPage.jsx`](src/pages/workspace/RecipesPage.jsx) | Saved benchmark recipes with target-dataset schema compatibility checks (`GET /api/evaluation/recipes/:id/check/:datasetId`). |
| `/exports` | [`ExportsPage.jsx`](src/pages/exports/ExportsPage.jsx) | RFC-4180 CSV, Structured JSON, and PostgreSQL SQL DDL/DML downloads with job selector dropdown, code preview modal, and audit log table ([module README](src/pages/exports/README.md)). |
| `/auth` | [`AuthPage.jsx`](src/pages/auth/AuthPage.jsx) | Single unified account portal wrapped with [`Session.jsx`](src/pages/auth/Session.jsx) (`<RequireSession />`), [`passwordPolicy.js`](src/pages/auth/passwordPolicy.js) (10+ chars / $\le 72$ bytes), interactive `.glb` specimen stage, and inline password rotation ([module README](src/pages/auth/README.md)). |

## Key Directories

- `public/engine/`, `public/instruments/`, `public/specimens/`: Blender-authored `.glb`, `.webp`, `.mp4`, and `.svg` assets (including `desk-{atlas,chronograph,comparator,feed,spindle,vault}.{glb,webp}` workspace instruments and `access.{glb,webp}`)
- `tools/`: Blender Python scripts (`build-holdout-engine.py`, `build-loom.py`, `build-signature.py`, `build-specimens.py`, `build-workbench.py`, `build-access.py`, `build-workspace-instruments.py`, `render-cohorts.py`, `render-distribution-film.py`)
- `src/components/`: `Layout.jsx`, `DeskInstrument.jsx`, `DeskScene.jsx`, `AuthSpecimenStage.jsx`, `EngineScene.jsx`, `SignatureDisplay.jsx`, `SignatureScene.jsx`, `SpecimenViewer.jsx`, `ui/WebGLErrorBoundary.jsx`
- `src/api/client.js`: Fetch client, `localStorage` JWT management (`dataforge_token`), and `API_BASE` (`import.meta.env.VITE_API_URL || '/api'`)

## Development & Build

```bash
cd frontend-react
npm install
npm run dev      # Vite dev server on http://localhost:5173 (proxies /api -> localhost:5000)
npm run build    # Production bundle in frontend-react/dist/
npm run preview  # Preview production build
```
