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
  - Vercel App: Linked via GitHub (`AnhadMahajan/DataForge` on `main`), builds `frontend-react/dist` via `vercel.json` and exposes `api/index.js` serverless Express bridge at `/api/*` (`https://data-forge-mocha.vercel.app`)
  - Express Backend Deployment: Render Web Service via `backend/render.yaml` / `render.yaml` or Docker container via `backend/Dockerfile`
  - Cloud Database: MongoDB Atlas cluster
  - Client API Routing: `frontend-react/src/api/client.js` defaults `API_BASE` to `/api` (proxied to `http://localhost:5000` in Vite dev, overridable via `VITE_API_URL`), with authenticated owner-scoped requests required across all data, synthesis, evaluation, and export routes.

---

## 🎯 Architecture Summary
1. **React 18 + Vite 5 Frontend (`frontend-react/`)**:
   - **Synthetic Data Studio (`/`, `pages/Studio.jsx`)**: Features `StudioBookends` (looping `/engine/distribution-study.mp4` contour study), a 5-chapter Holdout Engine scroll tour scrubbing Blender-authored `/engine/holdout-engine.glb` (`EngineScene.jsx` with `frameloop="demand"` & `.webp` stills), and `EvidenceRoom.jsx` (72-point Wasserstein shift console & 3D instrument drawer `/instruments/*.glb` via `SignatureDisplay` / `SignatureScene`). Blender generator scripts live in `frontend-react/tools/*.py`.
   - **Datasets & Schema Profiler (`/datasets`, `pages/datasets/DatasetsPage.jsx`)**: Drag-and-drop CSV/JSON upload, one-click `Import Sample Churn Dataset` (`POST /api/datasets/sample`), inline `Target Column` selector (`PATCH /api/datasets/:id`), search & catalog management, empirical IQR outlier/missingness + categorical frequency bar profiling, and 20-row previews.
   - **Synthesizer & Holdout Lab (`/synthesizer`, `pages/synthesizer/SynthesizerPage.jsx` + `Manifold3DViewer.jsx`)**: Runs `copula`, `kde`, `smote`, and `gaussian_jitter` in either `Holdout Benchmark (TSTR / TRTR)` (classification + regression KNN, `runs: 1..5` multi-seed `mean ± std`) or `Synthesize + Audit Only` mode, renders interactive 3D Real vs. Synthetic manifolds, per-column KS/Wasserstein/TVD/missing-drift fidelity tables, saved job/report management, and side-by-side report comparisons.
   - **Exports & Audit (`/exports`, `pages/exports/ExportsPage.jsx`)**: RFC-4180 CSV, Structured JSON, and PostgreSQL-only SQL DDL/DML exports (`DROP TABLE` opt-in) with saved job dropdown, `CodePreviewModal`, and owner-scoped `AuditLogTable`.
   - **Account Portal (`/auth`, `pages/auth/AuthPage.jsx` + `AuthSpecimenStage.jsx`)**: Single unified account model (`role` removed), archival studio aesthetic with 4 interactive `.glb` specimen switchers (`Holdout Vault`, `Copula Manifold`, `Density Lattice`, `Pattern Loom`), password strength meter, and inline `Change Password` form (`PUT /api/auth/password`). Retired demo logins (`admin@dataforge.ai`, `researcher@dataforge.ai`) remain blocked.
2. **Generative Synthesis & Evaluation Suite (`backend/services/`)**:
   - `synthesisEngine.js` & `inputValidation.js`: Supports `copula`, `kde`, `smote`, `gaussian_jitter` (classification & continuous regression targets) with cell/row/byte/work budgets (`100` cols, `500k` cells, `10k` rows, `2 MiB`).
   - `tstrEngine.js`: Single- or multi-seed (`runs: 1..5`) `knn`-only `EXPLORATORY` benchmark (`TSTR` / `AUGMENTED_TRTR` for classification and $R^2$/RMSE/MAE KNN regression) with v2 split provenance & `summaryStats`.
3. **4-Tier Statistical Fidelity & Privacy Audit (`fidelityEngine.js`)**:
   - 2-Sample Kolmogorov-Smirnov (handles ties; `p = null` on ties or $n < 20$)
   - Exact empirical CDF Wasserstein-1 Distance
   - Frobenius Covariance Norm (complete numeric rows standardized by real-data scales)
   - Distance to Closest Record (DCR) & full-row `exactDuplicateCount` (`privacyGuarantee: false`)
4. **Express.js & MongoDB MVC Architecture (`backend/` + `api/index.js`)**:
   - **App & Security (`backend/app.js`, `backend/config/security.js`, `backend/utils/ownedResource.js`)**: Side-effect-free `createApp()`, strict `JWT_SECRET` ($\ge 32$ chars, no defaults), global/auth/compute rate limiters, 2-request compute concurrency cap, and strict owner-scoped access across all routes.
   - **MVC File Hierarchy**: `config/`, `models/`, `controllers/`, `routes/`, `middlewares/`, `services/`, `utils/`, `tests/` (`43/43` passing via `npm test`).
   - **Verification**: `npm test` (`43/43` passing), `cd frontend-react && npm run build` (`2,216` modules, chunk-split with zero warnings), and Playwright E2E verification completed on 2026-12-07. See `docs/review-fixes.md`.
