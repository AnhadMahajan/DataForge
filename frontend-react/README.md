# DataForge Frontend (`frontend-react/`)

React 18 + Vite 5 + Three.js / R3F frontend for the DataForge Synthetic Data Studio and Workbench.

## Architecture & Routes

Routing is configured in [`src/App.jsx`](src/App.jsx) inside [`src/components/Layout.jsx`](src/components/Layout.jsx) (`studio-shell`):

| Route | Entry Component | Highlights |
| --- | --- | --- |
| `/` | [`Studio.jsx`](src/pages/Studio.jsx) | Synthetic Data Studio: [`StudioBookends.jsx`](src/pages/StudioBookends.jsx) distribution study video (`/engine/distribution-study.mp4`), 5-chapter Holdout Engine tour scrubbing Blender-authored `/engine/holdout-engine.glb` via [`EngineScene.jsx`](src/components/EngineScene.jsx) with `.webp` stills, and [`EvidenceRoom.jsx`](src/pages/EvidenceRoom.jsx) interactive Wasserstein shift console & 3D instrument drawer ([`SignatureDisplay.jsx`](src/components/SignatureDisplay.jsx) / [`SignatureScene.jsx`](src/components/SignatureScene.jsx)). |
| `/datasets` | [`DatasetsPage.jsx`](src/pages/datasets/DatasetsPage.jsx) | CSV/JSON ingestion, catalog search, statistical schema & IQR outlier profiling, and row slice previews ([module README](src/pages/datasets/README.md)). |
| `/synthesizer` | [`SynthesizerPage.jsx`](src/pages/synthesizer/SynthesizerPage.jsx) | `copula`, `kde`, `smote`, and `gaussian_jitter` synthesis; lazy-loaded [`Manifold3DViewer.jsx`](src/pages/synthesizer/Manifold3DViewer.jsx); KS/Wasserstein/DCR diagnostics; and exploratory KNN holdout benchmarks (`TSTR` / `AUGMENTED_TRTR`). |
| `/exports` | [`ExportsPage.jsx`](src/pages/exports/ExportsPage.jsx) | RFC-4180 CSV, Structured JSON, and PostgreSQL SQL DDL/DML downloads, code preview modal, and audit log table ([module README](src/pages/exports/README.md)). |
| `/auth` | [`AuthPage.jsx`](src/pages/auth/AuthPage.jsx) | JWT authentication, RBAC role selection, and password strength meter ([module README](src/pages/auth/README.md)). |

## Key Directories

- `public/engine/`, `public/instruments/`, `public/specimens/`: Blender-authored `.glb`, `.webp`, `.mp4`, and `.svg` assets
- `tools/`: Blender Python scripts (`build-holdout-engine.py`, `build-loom.py`, `build-signature.py`, `build-specimens.py`, `build-workbench.py`, `render-cohorts.py`, `render-distribution-film.py`)
- `src/components/`: `Layout.jsx`, `EngineScene.jsx`, `SignatureDisplay.jsx`, `SignatureScene.jsx`, `SpecimenViewer.jsx`, plus `ui/WebGLErrorBoundary.jsx`
- `src/api/client.js`: Fetch client, `localStorage` JWT management (`dataforge_token`), and `API_BASE` (`import.meta.env.VITE_API_URL || '/api'`)

## Development & Build

```bash
cd frontend-react
npm install
npm run dev      # Vite dev server on http://localhost:5173 (proxies /api -> localhost:5000)
npm run build    # Production bundle in frontend-react/dist/
npm run preview  # Preview production build
```
