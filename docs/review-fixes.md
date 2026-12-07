# Review fixes — current contract and rollout

## Architecture retained
React/Vite calls Express controllers and pure JavaScript services; MongoDB stores datasets, jobs and reports. `backend/app.js` builds the app without opening a socket or connecting to a database. `backend/server.js` loads configuration and supplies the database connection gate.

## Supported science
- Generators: `copula`, `kde`, `smote`, `gaussian_jitter`. Unknown algorithms (including ADASYN) return 400.
- Classification targets (`targetCol`, `taskType: "classification"`, 2–50 discrete nonmissing classes) and continuous regression targets (`targetCol`, `taskType: "regression"`, finite numeric values with $\ge 2$ distinct values) are explicitly supported. SMOTE adds rows to the smallest classification class(es) and is rejected for regression or unlabeled runs.
- Benchmarks support `modelType: "knn"` only (`3`-NN classifier for classification accuracy/F1/confusion matrix; `3`-NN regressor for continuous $R^2$/RMSE/MAE), across `runs: 1..5` holdout seeds (`mean ± std` in `summaryStats`). All results are `EXPLORATORY`, without multi-model comparison, statistical significance claims, or automatic deployment recommendations.
- SMOTE evaluates augmented real training (`benchmarkMode: "AUGMENTED_TRTR"`); density generators evaluate synthetic-only training (`"TSTR"`). Both models use the same real-training-fitted imputation/scaling/category vocabulary and untouched real test rows.
- The benchmark owns splitting and generation. It rejects `syntheticData`, `synthesisJobId` and `syntheticJobId`. Standalone synthesis jobs remain useful for export/fidelity auditing but cannot establish holdout provenance retroactively.
- Persisted version-2 provenance includes source hash, train/test indices, seed, schema and algorithm parameters. A source hash identifies a dataset version; immutable source snapshots are not retained automatically. Historical reports are marked `LEGACY_UNVERIFIED` and must be recomputed.
- Audit: KS distance handles ties; approximate continuous KS p-values are `null` for ties or fewer than 20 observations in either sample. Wasserstein integrates empirical CDF differences exactly. Covariance uses complete numeric rows standardized by real-data scales. Missingness and categorical total variation are separate fields.
- `exactDuplicateCount` and `nonDuplicateRate` compare full, typed rows. Mixed-feature DCR uses standardized numeric differences and categorical/missingness mismatches. None of these metrics guarantees privacy; `privacyGuarantee` is false.
- Stratification assumes independent rows. Grouped/time-series datasets and strategy tuning need independent splitting/validation protocols. The app does not certify such datasets.

## Benchmark request

Authenticated `POST /api/evaluation/tstr` (or `/api/benchmark/tstr`):

```json
{
  "datasetId": "<owned-dataset-id>",
  "targetCol": "Churn",
  "taskType": "classification",
  "modelType": "knn",
  "algorithm": "copula",
  "rowCount": 200,
  "seed": 42,
  "testSize": 0.25,
  "params": {"correlationPreservation": true}
}
```

Alternatively provide `headers` and `realData`. Responses contain `data.job` (including exportable `jobId`), `data.fidelity`, `data.tstrBenchmark` and provenance. Persistence errors return errors, never ephemeral success IDs or demo metrics. If report persistence fails after job creation, the completed job remains in the owner's job list; rerunning creates another job.

## Access and configuration
- `PATCH /api/datasets/:id` updates owner-scoped mutable metadata (`targetColumn` validated against `dataset.headers`, or `name`); `POST /api/datasets/sample` imports a 280-row Customer Churn Benchmark into the signed-in account. All dataset/job/report/export routes (except public `GET /api/export` metadata and `GET /api/health`) require single-account JWT authentication and strict owner-scoped queries (`role` and `authorize` have been removed). Retired demo identities `admin@dataforge.ai` and `researcher@dataforge.ai` remain blocked.

Set a unique random `JWT_SECRET` of at least 32 characters. Published defaults are rejected at startup. Generate one with:

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Local development now uses `/api` and the Vite proxy. Set `VITE_API_URL` only for an intentional remote target. Configure `TRUST_PROXY_HOPS` for the actual deployment topology, not an arbitrary forwarded header. Optional `CORS_ORIGIN` accepts a comma-separated allowlist.

Default compute limits: 100 columns, 500,000 input/output cells, 10,000 generated rows, 2 MiB conservative estimated output, and a 20,000,000 operation work budget. Configure `MAX_INPUT_CELLS`, `MAX_OUTPUT_CELLS`, `MAX_OUTPUT_ROWS`, `MAX_OUTPUT_BYTES`, `MAX_COMPUTE_WORK`. Requests are limited to 120/minute/IP globally, 20/minute/IP for auth and 15/minute/IP for compute. A process permits two in-flight compute requests. Limits are per process; horizontal deployments require an external shared limiter for aggregate enforcement. Large workloads should use workers, rather than raising synchronous work limits without profiling.

SQL export is explicitly PostgreSQL-only; unsupported dialects return 400. DROP TABLE is opt-in. CSV honors the selected delimiter. Export previews do not substitute public seeded jobs or fake audit events.

## Rollout (not executed against production)
1. Set a fresh production signing secret and retire/reset any historically published credentials. Rotation invalidates old sessions. Local insecure `.env` JWT configuration was replaced during this implementation; production secrets were not accessed or changed.
2. Back up the database. For each legacy ownerless record, establish its legitimate owner out-of-band. Use an explicit ID-to-owner mapping and an atomic filter `{_id: recordId, createdBy: null}` when assigning ownership. Check referenced datasets/jobs belong to the same owner. Never bulk-assign all unowned records to a requesting user. Existing records owned by retired demo users also need an explicitly reviewed reassignment.
3. Deploy backend and frontend together: request/response contracts, retired identities and privacy fields changed. Update external clients using the request above. Old exported API collections may contain historical examples; this document is authoritative.
4. Re-run evaluations rather than relabeling old scores. Inspect saved provenance and both model metrics on staging fixtures with known answers.
5. Validate real MongoDB saves, ownership filters, indexes and deployment proxy configuration in staging. No live database or production endpoint was exercised here.

Demo seeding requires `ALLOW_DEMO_SEED=true`, a nonproduction environment and a unique `DEMO_SEED_PASSWORD` of at least 16 characters. It seeds low-privilege fixture owners and a dataset only; no invented jobs/reports.

## Verification

Verified on `2026-12-07`: `npm test` (`43/43` tests passing across `api.test.js` and `science.test.js`), `cd frontend-react && npm run build` (clean production bundle, zero chunk-size warnings), and live Vercel + local Vite Playwright MCP E2E verification (`/auth` specimen switcher + password rotation, `/datasets` sample import + categorical balance bars + target update, `/synthesizer` per-column fidelity table + regression/multi-seed benchmarks + report side-by-side comparison, `/exports` job selection + PostgreSQL DDL preview + `AuditLogTable`). HTTP tests mock Mongoose models with disposable local listeners; science tests are in-memory.
