# CE1 — DataForge Vanilla HTML / CSS / JavaScript + Storage Backend

First continuous evaluation (CE1) milestone preserved from commit `5d44fa8~1`:

- **`frontend/`**: Static multi-page vanilla HTML, CSS, and JavaScript web application (`index.html`, `login.html`, `signup.html`, `dashboard.html`, `upload.html`, `synthesizer-lab.html`, `experiment.html`, `results.html`, `reports.html`, `settings.html`, plus modular `css/`, `js/pages/`, `js/services/`, `js/components/`, `js/utils/`, `js/workers/`, `images/`, `models/`).
- **`dev-server.js`**: Zero-dependency Node HTTP static server serving `CE1/frontend/` on `http://localhost:3005`.
- **`backend/`**: Original Express.js & MongoDB REST API snapshot used by CE1 for dataset storage, synthesis, evaluation, and export.

## Running CE1 Locally

```bash
# Terminal 1: Start CE1 storage backend API (port 5000)
node CE1/backend/server.js

# Terminal 2: Start CE1 static frontend server (port 3005)
node CE1/dev-server.js
```
