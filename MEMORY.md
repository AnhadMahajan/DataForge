# DataForge — Project Memory & Architecture Context

> **Primary Second Brain Vault:** `C:/Users/amanm/OneDrive/Desktop/Obsidian/personal`  
> **Master Project Note:** `[[Projects/DataForge]]`  
> **Architecture Blueprint:** `[[Architecture/DataForge_Synthetic_Intelligence_Pipeline]]`  
> **Dev Log:** `[[Dev Logs/2026-08-30 - DataForge Universal ML and Hybrid Architecture]]`

---

## 📌 Project Identity
- **Name:** DataForge (Tabular Synthetic Data & Augmentation Intelligence Platform)
- **Tech Stack:** Express.js 4.21, Mongoose 8.9 (MongoDB Atlas), Node.js v20+, React 18.3, Vite 5.4, React Router 6, Three.js / React Three Fiber / Drei, Lucide React.
- **Ports:**
  - Frontend Dev Server (Vite): `http://localhost:5173` (with `/api` proxy to port `5000`)
  - Express.js & MongoDB MVC Backend: `http://localhost:5000` (API Health: `http://localhost:5000/api/health`)

- **Deployment & Cloud Hosting:**
  - Vercel App: Linked via GitHub (`AnhadMahajan/DataForge` on `main`), builds `FE/dist` via `vercel.json` and exposes `api/index.js` serverless Express bridge (`CE2/server.js` + `CE2/services/**`) at `/api/*` (`https://data-forge-mocha.vercel.app`)
  - Express Backend Deployment: Render Web Service via `CE2/render.yaml` / `render.yaml` or Docker container via `CE2/Dockerfile`
  - Cloud Database: MongoDB Atlas cluster
  - Client API Routing: `FE/src/api/client.js` defaults `API_BASE` to `/api` (proxied to `http://localhost:5000` in Vite dev, overridable via `VITE_API_URL`), with authenticated owner-scoped requests required across all data, synthesis, evaluation, and export routes.

---

## 🎯 Architecture Summary
1. **React 18 + Vite 5 Frontend (`FE/`)**:
   - **Synthetic Data Studio (`/`, `pages/Studio.jsx`)**: Features `StudioBookends` (looping `/engine/distribution-study.mp4` contour study), a 5-chapter Holdout Engine scroll tour scrubbing Blender-authored `/engine/holdout-engine.glb` (`EngineScene.jsx` with `frameloop="demand"` & `.webp` stills), and `EvidenceRoom.jsx` (72-point Wasserstein shift console & 3D instrument drawer `/instruments/*.glb` via `SignatureDisplay` / `SignatureScene`). Blender generator scripts live in `FE/tools/*.py`.
   - **Datasets & Schema Profiler (`/datasets`, `pages/datasets/DatasetsPage.jsx` + `/inspection`, `pages/workspace/InspectionPage.jsx`)**: Drag-and-drop CSV/JSON upload, one-click `Import Sample Churn Dataset` (`POST /api/datasets/sample`), inline `Target Column` switcher (`PATCH /api/datasets/:id`), dataset inspection & baseline schema-drift diffing (`GET /api/datasets/:id/inspection`), empirical IQR outlier/missingness + categorical frequency bar profiling, and 20-row previews.
   - **Synthesizer, Runs, Reports & Recipes (`/synthesizer`, `/runs`, `/reports`, `/recipes`)**: Runs `copula`, `kde`, `smote`, and `gaussian_jitter` (via worker threads `benchmarkCompute.js`/`benchmarkWorker.js`), renders 3D Real vs. Synthetic manifolds, `DistributionReview.jsx` source-vs-generated distribution bars, per-column KS/Wasserstein/TVD/missing-drift fidelity tables, `knn` & depth-4 `decision_tree` holdout benchmarks (classification + regression with median/p90 absolute error percentiles, `1..5` seeds), starred jobs (`PATCH /api/synthesis/jobs/:id`), saved experiment recipes (`ExperimentRecipe`), and matched baseline repeats.
   - **Exports & Audit (`/exports`, `pages/exports/ExportsPage.jsx`)**: RFC-4180 CSV, Structured JSON, and PostgreSQL-only SQL DDL/DML exports (`DROP TABLE` opt-in) with saved job dropdown, `CodePreviewModal`, and owner-scoped `AuditLogTable`.
   - **Account & Session Guard (`/auth`, `pages/auth/{AuthPage,Session,passwordPolicy}.jsx|js`)**: `<RequireSession />` gates workspace routes (`/datasets`, `/inspection`, `/synthesizer`, `/runs`, `/reports`, `/recipes`, `/exports`); enforces $\ge 10$-char ($\le 72$-byte) passwords, `User.sessionVersion` invalidation on password rotation, and Blender `/instruments/access.glb` (`build-access.py`).
2. **CE1 Vanilla Milestone (`CE1/`)**:
   - Restored first continuous evaluation project: multi-page HTML/CSS/JS app (`CE1/frontend/`), Node static server (`CE1/dev-server.js`), and original backend API snapshot (`CE1/backend/`).
3. **Generative Synthesis & Evaluation Suite (`CE2/services/`)**:
   - `synthesisEngine.js`, `decisionTree.js`, `benchmarkCompute.js`, `benchmarkWorker.js`, `datasetInspection.js`, `experimentSettings.js`, `inputValidation.js`: Worker-thread isolation with HTTP close cancellation, deterministic CART decision tree (`maxDepth: 4, minLeaf: 2`), dataset diffing, and recipe compatibility checks.
   - `tstrEngine.js`: Single- or multi-seed (`runs: 1..5`) `knn` & `decision_tree` `EXPLORATORY` benchmark (`TSTR` / `AUGMENTED_TRTR` for classification and $R^2$/RMSE/MAE/median/p90 regression) with v2 split provenance & `summaryStats`.
4. **4-Tier Statistical Fidelity & Privacy Audit (`fidelityEngine.js`)**:
   - 2-Sample Kolmogorov-Smirnov (handles ties; `p = null` on ties or $n < 20$)
   - Exact empirical CDF Wasserstein-1 Distance
   - Frobenius Covariance Norm (complete numeric rows standardized by real-data scales)
   - Distance to Closest Record (DCR) & full-row `exactDuplicateCount` (`privacyGuarantee: false`)
5. **Express.js & MongoDB MVC Architecture (`CE2/` + `api/index.js`)**:
   - **App & Security (`CE2/app.js`, `CE2/config/security.js`, `CE2/utils/ownedResource.js`)**: Side-effect-free `createApp()`, strict `JWT_SECRET` ($\ge 32$ chars, no defaults), global/auth/compute rate limiters, 2-request compute concurrency cap, and strict owner-scoped access across all routes.
   - **MVC File Hierarchy (`CE2/`):** `config/`, `models/`, `controllers/`, `routes/`, `middlewares/`, `services/`, `utils/`, `tests/` (`50/50` passing via `npm test`).
   - **Workspace 3D Desk Instruments (`FE/src/components/DeskInstrument.jsx`, `DeskScene.jsx`, `FE/tools/build-workspace-instruments.py`):** Embeds pointer-tracked, pauseable orthographic R3F GLTF headers (`desk-atlas`, `desk-spindle`, `desk-chronograph`, `desk-comparator`, `desk-feed`, `desk-vault` `.glb`/`.webp`) with `WebGLErrorBoundary` fallback across `/datasets`, `/synthesizer`, `/runs`, `/reports`, `/exports`, and `/auth`.
   - **Verification**: `npm test` (`50/50` passing) and `cd FE && npm run build` (`2,227` modules, chunk-split with zero warnings) verified on 2026-12-09. See `docs/review-fixes.md`.
