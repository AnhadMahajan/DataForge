# Review fixes — current contract and rollout

## Architecture retained
React/Vite calls Express controllers and pure JavaScript services; MongoDB stores datasets, jobs and reports. `backend/app.js` builds the app without opening a socket or connecting to a database. `backend/server.js` loads configuration and supplies the database connection gate.

## Supported science
- Generators: `copula`, `kde`, `smote`, `gaussian_jitter`. Unknown algorithms (including ADASYN) return 400.
- Classification targets are explicit (`targetCol`, `taskType: "classification"`), nonmissing, with 2–50 classes. Numeric labels remain labels. SMOTE adds rows to the smallest class(es), with at least two training rows required in each sampled class.
- Benchmarks support `modelType: "knn"` only. All results are `EXPLORATORY`, from one stratified holdout. No regression, multi-model comparison, significance claim or automatic recommendation is made.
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
All dataset/job/report/export routes and legacy compute aliases require authentication and owner-scoped queries. Admin role is not an implicit cross-user bypass. Ownerless records are inaccessible; nothing is automatically claimed. Legacy publicly credentialed identities `admin@dataforge.ai` and `researcher@dataforge.ai` are retired, including existing tokens.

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

The browser smoke test could not reach the development server from the available browser tools. Frontend compilation passed; interactive rendering remains a staging/manual check.
`npm test`, `npm run backend:test`, and `node test-suite.js` run the same current Node tests and return failure exit codes. HTTP tests use mocked model methods with disposable local listeners; science tests are in-memory. They never load `.env` or touch Atlas. `npm run build` validates the frontend bundle.
