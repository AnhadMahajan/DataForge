# DataForge — Synthetic Data Intelligence & Generative Synthesis Engine

[![Live Production App](https://img.shields.io/badge/Production%20App-data--forge--mocha.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://data-forge-mocha.vercel.app)
[![Live API Telemetry](https://img.shields.io/badge/API%20Telemetry-200%20OK%20Atlas-06b6d4?style=for-the-badge&logo=express&logoColor=white)](https://data-forge-mocha.vercel.app/api/health)
[![Frontend React 18](https://img.shields.io/badge/Frontend-React%2018%20%2B%20R3F%20%2B%20Three.js-61DAFB?style=for-the-badge&logo=react&logoColor=black)](FE/README.md)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas%20Cluster-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/cloud/atlas)
[![Express.js](https://img.shields.io/badge/Backend-Express.js%204.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

> **Measure before you train. Stop guessing with synthetic data.**
>
> 🌐 **Live Web Application**: [https://data-forge-mocha.vercel.app](https://data-forge-mocha.vercel.app)  
> ⚡ **Live Backend API**: [https://data-forge-mocha.vercel.app/api/health](https://data-forge-mocha.vercel.app/api/health)

DataForge is a React and Express platform for tabular synthesis and exploratory classification benchmarks. It provides Gaussian Copula, KDE, mixed-feature SMOTE and Gaussian jitter, with training-only synthesis and preprocessing for held-out evaluation. See [the current API contract and rollout notes](docs/review-fixes.md) before deploying or interpreting results.

---

> [!IMPORTANT]
> ### 🚀 Live Production Quick Access & Evaluator Demo
> | Resource | Live URL / Value | Description |
> |---|---|---|
> | **Production Web App** | [`https://data-forge-mocha.vercel.app`](https://data-forge-mocha.vercel.app) | Full interactive mission-control web interface |
> | **System Health & Telemetry** | [`https://data-forge-mocha.vercel.app/api/health`](https://data-forge-mocha.vercel.app/api/health) | Live Atlas DB ping latency & server metrics |
> | **Seeded Benchmark Dataset** | ID: `6ae09e5b899143a8153192c6` | *Customer Churn Benchmark* (280 rows, 6 features, class imbalance) |
> | **Seeded Synthesis Job** | ID: `6ae0b4789ac1e085b0d6c779` | *Gaussian Copula 200-sample generation run* |
> 
> Create your own account. Published demo identities are retired; illustrative mode uses local fixtures without logging in.

---

## 📑 Table of Contents

- [The Problem: Blind Augmentation](#-the-problem-blind-augmentation)
- [Core Methodology: 4-Stage Scientific Pipeline](#-core-methodology-4-stage-scientific-pipeline)
- [Generative Synthesis Suite](#-generative-synthesis-suite)
- [Tabular Augmentation Algorithms](#-tabular-augmentation-algorithms)
- [Statistical Fidelity & Privacy Auditing](#-statistical-fidelity--privacy-auditing)
- [Hybrid Architecture (Cloud & Client)](#-hybrid-architecture-cloud--client)
- [React 18 + 3D Showcase & Workbench Application](#-react-18--3d-showcase--workbench-application)
- [Comprehensive REST API Reference](#-comprehensive-rest-api-reference)
  - [API Overview & Authentication](#api-overview--authentication)
  - [1. System Health & Atlas Telemetry](#1-system-health--atlas-telemetry)
  - [2. Authentication & Identity Management](#2-authentication--identity-management)
  - [3. Dataset Ingestion & Diagnostic Profiling](#3-dataset-ingestion--diagnostic-profiling)
  - [4. Mathematical Generative Synthesis Engine](#4-mathematical-generative-synthesis-engine)
  - [5. Statistical Fidelity & TSTR Benchmark Auditing](#5-statistical-fidelity--tstr-benchmark-auditing)
  - [6. Multi-Format Export Engine](#6-multi-format-export-engine)
  - [7. Compliance Audit Logging](#7-compliance-audit-logging)
- [Quick-Start cURL Cheat Sheet](#-quick-start-curl-cheat-sheet)
- [Local Development & Setup](#-local-development--setup)
- [Automated Testing & Verification](#-automated-testing--verification)
- [Repository Structure](#-repository-structure)
- [Scientific Integrity Guarantees](#-scientific-integrity-guarantees)
- [License](#-license)

---

## ⚡ The Problem: Blind Augmentation

In real-world machine learning workflows, engineers frequently encounter severe class imbalance, high data collection costs, or privacy constraints. The default reaction is often to blindly apply oversampling techniques (such as SMOTE or Gaussian jitter) without evaluating downstream generalization impact.

This naive approach introduces three critical failure modes:

1. **Silent Decision Boundary Distortion**: Generating synthetic samples along class boundaries often inflates minority recall while severely degrading majority class precision—a failure that is frequently masked by overall accuracy metrics.
2. **Overfitting to Synthetic Duplicates**: Naive oversampling creates dense clusters of near-identical records, leading classifiers to memorize synthetic artifacts rather than learning true underlying population distributions.
3. **Absence of Causal Diagnostics**: When model performance drops post-augmentation, practitioners lack diagnostic tooling to explain *why*.

**DataForge treats synthetic data as an empirical hypothesis to be validated, audited, and mathematically verified before model deployment.**

---

## 🔬 Core Methodology: 4-Stage Scientific Pipeline

```
  ┌─────────────────┐      ┌─────────────────────┐      ┌─────────────────────────┐      ┌───────────────────────────┐
  │   01 OBSERVE    │ ───► │   02 HYPOTHESIZE    │ ───► │      03 EXPERIMENT      │ ───► │       04 RECOMMEND        │
  │ Dataset Health  │      │ Candidate Strategies│      │    Controlled Trials    │      │  Causal Report & Verdict  │
  │ & Need Score    │      │ (Copula/SMOTE/etc.) │      │ (Zero-Leakage Repeats)  │      │ (Fidelity, Drift, Safety) │
  └─────────────────┘      └─────────────────────┘      └─────────────────────────┘      └───────────────────────────┘
```

### Stage 1: Observe (Diagnostic Profiling)
CSV/JSON ingestion normalizes headers and infers numeric, categorical and date columns. Profiles expose missingness, numeric summaries and categorical frequencies. Currency/percentage strings are not automatically treated as numeric.

### Stage 2: Configure
Choose the source dataset, explicit classification or continuous regression target, generator (`copula`, `kde`, `smote`, `gaussian_jitter`), row count, holdout repeats (`1..5`), and seed. ADASYN, SMOTE-Tomek, Bayesian networks, and VAEs are not implemented.

### Stage 3: Experiment
The server isolates holdout rows before fitting preprocessing or synthesis (stratified splits for classification; deterministic random splits for regression) inside a cancellable Node worker thread (`benchmarkWorker.js`). Evaluator arms support 3-NN (`knn`) and depth-4 CART (`decision_tree`, returning gain-share feature importances), with classification (accuracy/F1/confusion matrix) and continuous regression ($R^2$, RMSE, MAE, median/p90 absolute errors). Copula/KDE/jitter use TSTR; SMOTE compares real training against real training plus generated minority rows (`AUGMENTED_TRTR`). Provenance records source hash, split indices, parameters, schema and seeds.

### Stage 4: Inspect
Results are exploratory `EXPLORATORY` holdout measurements (`mean ± std` when multi-seed `runs > 1`) paired with per-column KS/Wasserstein/TVD/missing-drift diagnostics. They do not establish statistical significance, causal explanations, privacy guarantees, or an automated deployment recommendation. Grouped/temporal data requires a different splitting protocol.

---

## 🧬 Generative Synthesis Suite

DataForge includes standalone generative synthesizers capable of modeling and generating entirely new synthetic tabular datasets from scratch:

| Algorithm | Method | Key Strength |
|---|---|---|
| **Gaussian Copula** | Probability Integral Transform (PIT) $\to$ empirical rank CDF $\to$ standard normal mapping $\to$ positive semi-definite Cholesky factorization $\to$ inverse empirical quantile sampling | Samples empirical numeric marginals using a regularized latent correlation matrix; classification generation is conditional on the target. |
| **Multivariate KDE** | Gaussian kernel smoothing with Silverman's Rule of Thumb bandwidth estimator $h = 0.9 \cdot \min(\sigma, \frac{\text{IQR}}{1.34}) \cdot n^{-1/5}$ | Non-parametric; fits arbitrary multi-modal distributions without normality assumptions. |

---

## 📈 Tabular Augmentation Algorithms

Mixed-feature SMOTE samples the smallest class(es), excludes the target and anchor from neighbor interpolation, scales numeric distances, penalizes categorical mismatches and preserves the class label. Its generated rows augment real training rows in the benchmark. Gaussian jitter is also supported. Unsupported algorithm names are rejected rather than silently mapped to jitter.

---

## 🛡️ Statistical Fidelity & Privacy Auditing

Audits report tied-value-correct KS distances, exact empirical Wasserstein-1 distances, normalized covariance differences, categorical total variation, exact row duplication and mixed-feature closest-record distances. Approximate KS p-values are unavailable for ties and small samples; missing/unsupported metrics are `null`, never perfect scores. `nonDuplicateRate` is not a memorization or privacy guarantee.

---

## 🏗️ Hybrid Architecture (Cloud & Client)

DataForge pairs a modern **React 18 + Vite 5 + Three.js / React Three Fiber** single-page application (`FE/`, converted from `CE1/frontend/`) with a serverless **Express.js 4.21 MVC API** (`CE2/`, exposed to Vercel via `api/index.js`) backed by **MongoDB Atlas**, plus resilient offline/evaluator fallbacks when running disconnected:

```
                             ┌───────────────────────────────────────────────────────────┐
                             │            DataForge React SPA (FE/)                      │
                             │      Vite 5 · React 18 · R3F / Three.js · Studio UI       │
                             └─────────────────────────────┬─────────────────────────────┘
                                                           │
                       ┌───────────────────────────────────┴───────────────────────────────────┐
                       ▼                                                                       ▼
       ┌───────────────────────────────────────┐                               ┌───────────────────────────────────────┐
       │   Express.js 4.21 MVC REST API        │                               │   Client Fallback & Local Preview     │
       │   Vercel Serverless (api/index.js)    │                               │   Resilient Evaluator Mode            │
       │   or Local Server (CE2/server.js)     │                               │                                       │
       ├───────────────────────────────────────┤       Auto-Fallback /         ├───────────────────────────────────────┤
       │ • /api/auth, /datasets, /synthesis    │◄───── Deterministic Demo ────►│ • Seeded Customer Churn benchmark     │
       │ • /api/evaluation, /export, /health   │       When Unauthenticated    │ • Local fallback synthesis & metrics  │
       │ • Live MongoDB Atlas Mongoose ODM     │       or Offline              │ • Interactive 3D manifold inspection  │
       │ • Unified JWT Bearer + AuditLog       │                               │ • Browser Blob CSV/JSON/SQL downloads │
       └───────────────────┬───────────────────┘                               └───────────────────────────────────────┘
                           │
                           ▼
       ┌───────────────────────────────────────┐
       │        MongoDB Atlas Cluster          │
       │   users · datasets · synthesisjobs    │
       │   evaluationreports · auditlogs       │
       └───────────────────────────────────────┘
```

- **Cloud & Local API Routing (`FE/src/api/client.js`)**: Uses `VITE_API_URL` if defined; otherwise defaults to `https://data-forge-mocha.vercel.app/api` during local Vite development (`localhost` / `127.0.0.1`) and relative `/api` in production deployments (`vercel.json` rewrites `/api/(.*)` to `/api`). Vite also proxies `/api` to `http://localhost:5000` when targeting a local Express server via `VITE_API_URL=/api`.
- **Demo mode**: Explicit illustrative mode provides a small local preview. Failed live requests never substitute fixed audit/benchmark metrics. Local API requests use the Vite proxy unless `VITE_API_URL` is explicitly set.

---

## 🖥️ React 18 + 3D Showcase & Workbench Application

DataForge features a **Synthetic Data Studio** landing experience paired with an interactive workbench (`FE/`):
- **3D & Blender Pipeline**: Scroll-driven 5-chapter Holdout Engine tour ([`Studio.jsx`](FE/src/pages/Studio.jsx), [`EngineScene.jsx`](FE/src/components/EngineScene.jsx)) using Blender-authored GLTF scenes (`/engine/holdout-engine.glb`, `/instruments/*.glb`, `/specimens/*.glb`) with `frameloop="demand"`, still-frame `.webp` fallbacks, a looping distribution contour study (`/engine/distribution-study.mp4`), and an interactive SVG Wasserstein shift explorer ([`EvidenceRoom.jsx`](FE/src/pages/EvidenceRoom.jsx)).
- **Live Telemetry & Security**: Shared [`Layout.jsx`](FE/src/components/Layout.jsx) shell (`studio-shell`) checks session state in workspace routes; [`client.js`](FE/src/api/client.js) defaults `API_BASE` to `/api` (Vite proxy in dev, overridable via `VITE_API_URL`). All data, synthesis, evaluation, and export routes require JWT Bearer authentication and owner-scoped queries.

| Route | Component | Primary Function |
|---|---|---|
| `/` | [`Studio.jsx`](FE/src/pages/Studio.jsx) | Synthetic Data Studio: [`StudioBookends.jsx`](FE/src/pages/StudioBookends.jsx) distribution study video, 5-chapter Holdout Engine tour (`EngineScene.jsx`), and [`EvidenceRoom.jsx`](FE/src/pages/EvidenceRoom.jsx) interactive Wasserstein shift console & 3D instrument drawer (`SignatureDisplay` / `SignatureScene`). |
| `/datasets` | [`DatasetsPage.jsx`](FE/src/pages/datasets/DatasetsPage.jsx) | CSV/JSON ingestion, Sample Churn import (`POST /api/datasets/sample`), inline target switcher (`PATCH /api/datasets/:id`), empirical IQR & categorical balance bars (`ColumnProfilerTable`), and 20-row previews. |
| `/inspection` | [`InspectionPage.jsx`](FE/src/pages/workspace/InspectionPage.jsx) | Column issue diagnostics and baseline-vs-dataset schema diffing (`GET /api/datasets/:id/inspection`). |
| `/synthesizer` | [`SynthesizerPage.jsx`](FE/src/pages/synthesizer/SynthesizerPage.jsx) | Synthesis & preview (`copula`, `kde`, `smote`, `gaussian_jitter`), 3D manifold (`Manifold3DViewer`), `DistributionReview`, per-column fidelity, and `knn`/`decision_tree` holdout benchmarks (`1..5` splits). |
| `/runs`, `/reports`, `/recipes` | [`RunsPage`](FE/src/pages/workspace/RunsPage.jsx), [`ReportsPage`](FE/src/pages/workspace/ReportsPage.jsx), [`RecipesPage`](FE/src/pages/workspace/RecipesPage.jsx) | Paginated job history with starring, evaluation reports with matched repeat runs, and saved experiment recipes with schema compatibility checks. |
| `/exports` | [`ExportsPage.jsx`](FE/src/pages/exports/ExportsPage.jsx) | RFC-4180 CSV, Structured JSON, and PostgreSQL SQL DDL/DML (`DROP TABLE` opt-in), job selector dropdown, `CodePreviewModal`, and owner-scoped `AuditLogTable`. |
| `/auth` | [`AuthPage.jsx`](FE/src/pages/auth/AuthPage.jsx) | Unified JWT account portal with `<RequireSession />` guard (`Session.jsx`), 10+ char password policy (`passwordPolicy.js`), `sessionVersion` rotation, and Blender specimen stage. |

---

## 🔌 Comprehensive REST API Reference

The DataForge backend exposes a fully RESTful HTTP API deployed serverlessly on Vercel and backed by MongoDB Atlas.

### API Overview & Authentication

- **Live Base URL**: `https://data-forge-mocha.vercel.app/api`
- **Local Base URL**: `http://localhost:5000/api`
- **Authentication Scheme**: Standard HTTP Bearer Token:
  ```http
  Authorization: Bearer <your_jwt_token>
  ```
- **Content Types**: `application/json` (standard payloads) or `multipart/form-data` (file uploads).
- **Rate Limits & CORS**: Configured to accept authorized calls across research clients.

---

### 1. System Health & Atlas Telemetry

#### `GET /api/health`
Monitors API engine health, active MongoDB Atlas connection state, roundtrip database ping latency, Node.js memory footprint, and server uptime.

- **Authentication**: Not required (Public).
- **Response `200 OK`**:
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2026-10-28T01:05:00.000Z",
  "uptime": 1420.5,
  "db": {
    "status": "connected",
    "host": "ac-wg1qqp3-shard-00-01.ihsxz4p.mongodb.net:27017",
    "name": "dataforge",
    "pingMs": 95
  },
  "memory": {
    "rss": "85.2 MB",
    "heapTotal": "48.1 MB",
    "heapUsed": "32.4 MB"
  },
  "system": {
    "nodeVersion": "v20.18.0",
    "platform": "linux",
    "arch": "x64"
  },
  "endpoints": {
    "health": "/api/health",
    "auth": "/api/auth",
    "datasets": "/api/datasets",
    "synthesis": "/api/synthesis",
    "evaluation": "/api/evaluation",
    "export": "/api/export"
  }
}
```

---

### 2. Authentication & Identity Management

#### `POST /api/auth/register`
Creates a new unified studio account with salted bcrypt password hashing (`role` removed; any supplied role parameter is ignored).

- **Request Body**:
```json
{
  "name": "Dr. Sarah Chen",
  "email": "sarah.chen@university.edu",
  "password": "SecurePassword123!"
}
```

- **Response `201 Created`**:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "6ae102bc899143a8153193a1",
    "name": "Dr. Sarah Chen",
    "email": "sarah.chen@university.edu"
  }
}
```

#### `POST /api/auth/login`
Authenticates user credentials and returns a signed JWT Bearer token valid for 7 days.

- **Request Body**:
```json
{
  "email": "operator@example.com",
  "password": "<your-password>"
}
```

- **Response `200 OK`**:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "6ae09c1a899143a815319200",
    "name": "Lead Researcher",
    "email": "operator@example.com"
  }
}
```

#### `GET /api/auth/me` & `PUT /api/auth/password`
`GET /api/auth/me` retrieves the currently authenticated user's profile; `PUT /api/auth/password` rotates the account password after verifying `currentPassword`.

---

### 3. Dataset Ingestion & Diagnostic Profiling

#### `POST /api/datasets/upload`
Uploads a tabular dataset in CSV format (via `multipart/form-data`) or JSON records (via `application/json`), running automated statistical profiling, continuous-versus-categorical typing, and IQR outlier detection upon ingestion.

- **Headers**: `Authorization: Bearer <token>`
- **Option A (`multipart/form-data`)**: `file: churn_data.csv`, `name: "Telco Churn Q3"`, `targetColumn: "Churn"`
- **Option B (`application/json`)**:
```json
{
  "name": "Customer Churn Benchmark",
  "taskType": "classification",
  "targetColumn": "Churn",
  "data": [
    { "Tenure": 12, "MonthlyCharges": 65.5, "Contract": "Month-to-month", "Churn": 1 },
    { "Tenure": 48, "MonthlyCharges": 20.2, "Contract": "Two year", "Churn": 0 }
  ]
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "dataset": {
    "id": "6ae09e5b899143a8153192c6",
    "name": "Customer Churn Benchmark",
    "shape": { "rows": 280, "columns": 6 },
    "targetColumn": "Churn",
    "taskType": "classification",
    "imbalanceRatio": "7.54:1",
    "needScore": 78
  }
}
```

#### `GET /api/datasets`
Fetches a paginated catalog of all uploaded datasets.

- **Headers**: `Authorization: Bearer <token>`
- **Query Parameters**:
  - `page`: Page number (default: `1`).
  - `limit`: Items per page (default: `10`).
  - `search`: Filter by name keyword (e.g. `?search=churn`).
- **Response `200 OK`**:
```json
{
  "success": true,
  "count": 1,
  "totalPages": 1,
  "currentPage": 1,
  "datasets": [
    {
      "_id": "6ae09e5b899143a8153192c6",
      "name": "Customer Churn Benchmark",
      "shape": { "rows": 280, "columns": 6 },
      "targetColumn": "Churn",
      "createdAt": "2026-10-27T18:24:27.000Z"
    }
  ]
}
```

#### `GET /api/datasets/:id`
Retrieves detailed dataset metadata, statistical column profiles, IQR bounds, and a 20-row preview slice.

- **Headers**: `Authorization: Bearer <token>`
- **Response `200 OK`**:
```json
{
  "success": true,
  "dataset": {
    "_id": "6ae09e5b899143a8153192c6",
    "name": "Customer Churn Benchmark",
    "shape": { "rows": 280, "columns": 6 },
    "columns": ["Tenure", "MonthlyCharges", "TotalCharges", "Contract", "SupportTickets", "Churn"],
    "columnProfiles": {
      "MonthlyCharges": {
        "type": "numeric",
        "min": 18.25,
        "max": 118.75,
        "mean": 64.76,
        "std": 30.09,
        "iqr": { "q25": 35.5, "q75": 89.8 }
      }
    }
  },
  "preview": [
    { "Tenure": 1, "MonthlyCharges": 29.85, "TotalCharges": 29.85, "Contract": "Month-to-month", "SupportTickets": 3, "Churn": 1 }
  ]
}
```

#### `DELETE /api/datasets/:id`
Deletes a dataset and cascades removal of associated temporary artifacts.

---

### 4. Mathematical Generative Synthesis Engine

#### `POST /api/synthesis/run`
Executes mathematical generative tabular synthesis using Gaussian Copula, Multivariate Kernel Density Estimation (KDE), or SMOTE-NC oversampling.

- **Headers**: `Authorization: Bearer <token>`
- **Request Body**:
```json
{
  "datasetId": "6ae09e5b899143a8153192c6",
  "algorithm": "copula",
  "sampleCount": 200,
  "parameters": {
    "correlationPreservation": true,
    "noiseVariance": 0.05,
    "bandwidthMultiplier": 1.0,
    "kNeighbors": 5
  }
}
```
*Supported algorithms: `"copula"`, `"kde"`, `"smote"`.*

- **Response `201 Created`**:
```json
{
  "success": true,
  "job": {
    "id": "6ae0b4789ac1e085b0d6c779",
    "datasetId": "6ae09e5b899143a8153192c6",
    "algorithm": "copula",
    "status": "completed",
    "rowCount": 200,
    "durationMs": 42,
    "parameters": {
      "correlationPreservation": true,
      "noiseVariance": 0.05
    },
    "generatedData": [
      { "Tenure": 14, "MonthlyCharges": 72.1, "TotalCharges": 1009.4, "Contract": "Month-to-month", "SupportTickets": 2, "Churn": 1 }
    ]
  }
}
```

#### `GET /api/synthesis/jobs`
Lists all historical generative synthesis runs with execution statuses and parameters.

#### `GET /api/synthesis/jobs/:id`
Retrieves complete synthetic tabular records and metadata from a specific synthesis execution.

#### `DELETE /api/synthesis/jobs/:id`
Removes a synthesis job and frees stored matrix memory.

---

### 5. Statistical Fidelity & TSTR Benchmark Auditing

#### `POST /api/evaluation/audit`
Requires a Bearer token. Accepts owned `datasetId` and `synthesisJobId` references, or validated `headers`, `realData` and `syntheticData` matrices. Referenced jobs must match the source dataset/schema. Returns measured fidelity fields, `exactDuplicateCount`, `nonDuplicateRate` and `privacyGuarantee: false`; unavailable statistical values are `null`.

#### `POST /api/evaluation/tstr`
Requires a Bearer token. Generates its own synthetic training job after splitting the real source. Existing jobs or caller-provided synthetic rows are rejected because their holdout provenance cannot be established.

```json
{
  "datasetId": "<your-owned-dataset-id>",
  "targetCol": "Churn",
  "taskType": "classification",
  "modelType": "knn",
  "algorithm": "copula",
  "rowCount": 200,
  "testSize": 0.25,
  "seed": 42
}
```

The response contains `data.job`, `data.fidelity`, `data.tstrBenchmark` and `data.provenance`. The benchmark verdict is `EXPLORATORY`; `benchmarkMode` is `TSTR` or `AUGMENTED_TRTR`. A missing or zero baseline produces `tstrRetention: null`. See [current contract](docs/review-fixes.md) for limits and reproducibility details.

#### `GET /api/evaluation/reports`
Lists all historical empirical evaluation and audit reports.

#### `GET /api/evaluation/reports/:id`
Retrieves a specific evaluation report with full per-class metrics and confusion matrix breakdown.

---

### 6. Multi-Format Export Engine

#### `GET /api/export`
Discovers supported export formats, specification dialects, and MIME types.

- **Response `200 OK`**:
```json
{
  "success": true,
  "supportedFormats": ["csv", "json", "sql"],
  "dialects": {
    "sql": ["postgresql"]
  }
}
```

#### `POST /api/export/csv`
Streams RFC-4180 compliant CSV files with strict delimiter escaping and CRLF line terminators.

- **Request Body**:
```json
{
  "jobId": "6ae0b4789ac1e085b0d6c779",
  "filename": "synthetic_churn_copula.csv",
  "delimiter": ",",
  "quoteStrings": true
}
```
- **Response**: `200 OK` with `Content-Type: text/csv` and `Content-Disposition: attachment; filename="synthetic_churn_copula.csv"`.

#### `POST /api/export/json`
Generates structured JSON with embedded metadata headers or raw row arrays.

- **Request Body**:
```json
{
  "jobId": "6ae0b4789ac1e085b0d6c779",
  "formatted": true,
  "includeMetadata": true
}
```
- **Response**: `200 OK` with `Content-Type: application/json`.

#### `POST /api/export/sql`
Generates relational SQL DDL (`CREATE TABLE` with auto-inferred SQLite/PostgreSQL/MySQL types) alongside batch multi-row `INSERT INTO` statements.

- **Request Body**:
```json
{
  "jobId": "6ae0b4789ac1e085b0d6c779",
  "tableName": "synthetic_customers",
  "dialect": "postgresql",
  "batchSize": 100
}
```
- **Response**: `200 OK` with generated SQL script:
```sql
CREATE TABLE IF NOT EXISTS synthetic_customers (
  id SERIAL PRIMARY KEY,
  tenure INTEGER,
  monthly_charges NUMERIC(10, 2),
  total_charges NUMERIC(10, 2),
  contract VARCHAR(255),
  churn INTEGER
);

INSERT INTO synthetic_customers (tenure, monthly_charges, total_charges, contract, churn)
VALUES
  (14, 72.10, 1009.40, 'Month-to-month', 1),
  (36, 45.20, 1627.20, 'One year', 0);
```

---

### 7. Compliance Audit Logging

Every critical platform action (data upload, synthesis run, evaluation, and dataset export) is automatically recorded in the MongoDB `audit_logs` collection:

- **Schema Fields**: `userId`, `action` (`DATASET_UPLOAD`, `SYNTHESIS_RUN`, `EVALUATION_AUDIT`, `EXPORT_CSV`, `EXPORT_SQL`), `resourceId`, `ipAddress` (with reverse proxy resolution), `userAgent`, and `timestamp`.
- **Non-Blocking Resilience**: Audit record creation operates asynchronously and never blocks critical API responses.

---

## ⚡ Quick-Start cURL Cheat Sheet

You can interact directly with the live deployed backend using standard `curl` commands:

### 1. Check Live Atlas Telemetry
```bash
curl https://data-forge-mocha.vercel.app/api/health
```

### 2. Authenticate & Obtain JWT Token
```bash
curl -X POST https://data-forge-mocha.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"operator@example.com","password":"<your-password>"}'
```

### 3. Fetch Pre-Seeded Benchmark Dataset Metadata
```bash
curl https://data-forge-mocha.vercel.app/api/datasets/6ae09e5b899143a8153192c6 \
  -H "Authorization: Bearer <PASTE_TOKEN_HERE>"
```

### 4. Trigger a Gaussian Copula Synthesis Run
```bash
curl -X POST https://data-forge-mocha.vercel.app/api/synthesis/run \
  -H "Authorization: Bearer <PASTE_TOKEN_HERE>" \
  -H "Content-Type: application/json" \
  -d '{
    "datasetId": "6ae09e5b899143a8153192c6",
    "algorithm": "copula",
    "sampleCount": 100,
    "parameters": { "noiseVariance": 0.05, "correlationPreservation": true }
  }'
```

### 5. Run Downstream TSTR Utility Evaluation
```bash
curl -X POST https://data-forge-mocha.vercel.app/api/evaluation/tstr \
  -H "Authorization: Bearer <PASTE_TOKEN_HERE>" \
  -H "Content-Type: application/json" \
  -d '{
    "datasetId": "6ae09e5b899143a8153192c6",
    "syntheticJobId": "6ae0b4789ac1e085b0d6c779",
    "taskType": "classification"
  }'
```

### 6. Export Synthesized Data to Relational SQL
```bash
curl -X POST https://data-forge-mocha.vercel.app/api/export/sql \
  -H "Authorization: Bearer <PASTE_TOKEN_HERE>" \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "6ae0b4789ac1e085b0d6c779",
    "tableName": "synthetic_churn_data",
    "dialect": "postgresql"
  }'
```

---

## 🛠️ Local Development & Setup

### Prerequisites
- Node.js 18+ or 20+
- MongoDB instance (local or free cloud MongoDB Atlas cluster)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/AnhadMahajan/DataForge.git
cd DataForge
npm install
cd CE2 && npm install && cd ..
cd FE && npm install && cd ..
```

### 2. Configure Environment (`CE2/.env` & optional `FE/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.ihsxz4p.mongodb.net/dataforge?retryWrites=true&w=majority
JWT_SECRET=<unique-random-secret-at-least-32-characters>
CLIENT_URL=http://localhost:5173
```
During local Vite development (`localhost:5173`), `FE/src/api/client.js` defaults `API_BASE` to `/api` and proxies requests to `http://localhost:5000` via `FE/vite.config.js`. Set `VITE_API_URL` only when targeting an intentional remote backend. `JWT_SECRET` must be a unique random string of at least 32 characters (`CE2/config/security.js` rejects published defaults).

### 3. Launch Development Servers & Build
```bash
# Option A: Run React + Vite Frontend (FE/ -> http://localhost:5173)
npm run dev

# Option B: Run Express & MongoDB MVC Backend (CE2/ -> http://localhost:5000)
npm run backend
# Or with Node file watch reload:
npm run backend:dev

# Option C: Build React Production Bundle (FE/dist/)
npm run build

# Option D: Run CE1 Vanilla HTML/CSS/JS Static Server (CE1/ -> http://localhost:3005)
npm run ce1
```

---

## 🧪 Verification & Integration Checks

### 1. React + Vite Production Bundle Verification
Validates JSX compilation and asset resolution:
```bash
cd FE
npm run build
```

### 2. Backend Security, API & Science Tests (`CE2/tests/*.test.js`)
Runs 50 isolated in-memory / mocked HTTP and science tests covering authentication, sessionVersion rotation, owner scoping, JWT secret validation, compute budgets, synthesis/preview/star, dataset inspection, matched recipes, regression & multi-seed `knn`/`decision_tree` benchmarks, KS/Wasserstein/DCR math, and CSV/PostgreSQL exports (without touching `.env` or Atlas):
```bash
npm test
# Equivalent aliases: npm run backend:test, node test-suite.js
```

---

## 📁 Repository Structure

```
DataForge/
├── api/
│   └── index.js                     # Vercel serverless entrypoint importing CE2/server.js
├── CE1/                             # First Evaluation Milestone (Vanilla HTML/CSS/JS + Storage API)
│   ├── backend/                     # Original Express & MongoDB REST API used in CE1
│   ├── frontend/                    # Vanilla multi-page HTML, CSS, JavaScript, images & GLBs
│   ├── dev-server.js                # Zero-dependency Node HTTP server (Port 3005)
│   └── README.md                    # CE1 documentation & local run commands
├── CE2/                             # Express.js 4.21 & MongoDB Mongoose 8.9 MVC Backend
│   ├── app.js                       # Side-effect-free createApp() with rate/compute limits & routes
│   ├── config/                      # DB connection (db.js) & JWT/retired-user policy (security.js)
│   ├── controllers/                 # MVC Controllers (auth, dataset, synthesis, evaluation, export)
│   ├── docs/                        # Postman & Thunder Client suites
│   ├── middlewares/                 # authMiddleware (JWT), uploadMiddleware (Multer), errorMiddleware
│   ├── models/                      # Mongoose Models (User, Dataset, SynthesisJob, EvaluationReport, AuditLog)
│   ├── routes/                      # Modular Express Routers (/api/health, /api/auth, /api/datasets, etc.)
│   ├── services/                    # Synthesis, Fidelity, TSTR/Holdout, Profiling & Input Validation
│   ├── scripts/                     # Seed script (backend/scripts/seed.js, gated by ALLOW_DEMO_SEED)
│   ├── tests/                       # Isolated Node test suites (api.test.js, science.test.js)
│   ├── utils/                       # JWT helper (generateToken.js) & ownership scope (ownedResource.js)
│   ├── Dockerfile                   # Hardened Node.js 20 Alpine production container
│   ├── package.json                 # Backend dependencies & scripts
│   ├── render.yaml                  # Render Cloud deployment blueprint
│   ├── server.js                    # Express listener & MongoDB connection bootstrap (Port 5000)
│   └── test-backend.js              # Forwards to node --test backend/tests/*.test.js
│
├── docs/
│   ├── holdout-storyboard.jpg       # Storyboard reference
│   └── review-fixes.md              # Current security, science & rollout specification
│
├── FE/                              # Vite 5 + React 18 SPA & Synthetic Data Studio (Port 5173)
│   ├── public/
│   │   ├── engine/                  # Holdout engine GLB, chapter WebPs & distribution-study.mp4
│   │   ├── instruments/             # Workbench & Desk instrument GLBs & WebPs (desk-*, access, profile, generate, export)
│   │   └── specimens/               # Specimen GLBs & SVGs (distribution, holdout, matrix)
│   ├── src/
│   │   ├── api/client.js            # Fetch wrapper, JWT storage & /api routing
│   │   ├── components/              # Layout, DeskInstrument, DeskScene, AuthSpecimenStage, EngineScene, SignatureDisplay, SignatureScene, SpecimenViewer, ui/WebGLErrorBoundary
│   │   ├── pages/                   # Studio, StudioBookends, EvidenceRoom, datasets/, synthesizer/, workspace/, exports/, auth/
│   │   ├── App.jsx                  # React Router routes (/, /auth, /datasets, /inspection, /synthesizer, /runs, /reports, /recipes, /exports)
│   │   ├── studio.css               # Studio design system & layout styles
│   │   └── main.jsx                 # React 18 root mount
│   ├── tools/                       # Blender Python asset build/render scripts (*.py)
│   ├── index.html                   # SPA entry HTML
│   ├── package.json                 # React, R3F, Drei, Three, Lucide React
│   ├── README.md                    # Frontend module & architecture documentation
│   └── vite.config.js               # Vite /api proxy to localhost:5000 & manual vendor chunks
│
├── MEMORY.md                        # Persistent project architecture & memory summary
├── package.json                     # Root orchestrator scripts ("dev", "backend", "ce1", "build", "test")
├── render.yaml                      # Root Render.com Blueprint configuration (rootDir: CE2)
├── README.md                        # Main platform documentation
├── test-suite.js                    # Forwards to node --test CE2/tests/*.test.js
└── vercel.json                      # Vercel config building FE/dist & bundling CE2/services/** for /api/*
```

---

## 🔒 Scientific Integrity and Limits

- Holdout rows are isolated before synthesis and preprocessing in the benchmark service.
- Single-holdout results are exploratory, not statistically significant recommendations.
- Exact duplication and closest-record distances are diagnostics, not privacy guarantees.
- Historical reports without version-2 split provenance are returned as `LEGACY_UNVERIFIED`.
- The complete contract, tests and deployment migration checklist are in [review-fixes.md](docs/review-fixes.md).

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for complete terms and conditions.

---

*Built with empirical rigor by [Anhad Mahajan](https://github.com/AnhadMahajan).*
