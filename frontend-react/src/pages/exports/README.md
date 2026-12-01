# Exports & Compliance Audit Module

Located in `frontend-react/src/pages/exports/`, this module implements the multi-format synthetic data exporter and compliance audit trail using the Obsidian HUD design system.

## Components & Utilities

- **`ExportsPage.jsx`**: Main page container wiring together format selection, export configuration, API calls, code preview modal, file downloads, and the audit log table.
- **`ExportStatsBar.jsx`**: Displays summary pills for supported formats, SQL dialect count, and RFC-4180 compliance.
- **`FormatSelectorCards.jsx`**: Interactive radio-style cards for selecting between **RFC-4180 CSV**, **Structured JSON**, and **Relational SQL DDL**.
- **`ExportOptionsPanel.jsx`**: Configuration form for Synthesis Job ID (default `6ae0b4789ac1e085b0d6c779`), output filename / SQL table name, SQL dialect (`postgresql`, `mysql`, `sqlite`), and CSV delimiter.
- **`CodePreviewModal.jsx`**: Modal dialog for inspecting generated JSON or SQL DDL output with 1-click **Copy to Clipboard** and **Download File** actions.
- **`AuditLogTable.jsx`**: Displays recent compliance actions (`DATASET_UPLOAD`, `SYNTHESIS_RUN`, `EXPORT_CSV`, `EXPORT_SQL`) with timestamps and status badges.
- **`exportService.js`**: API helpers (`getExportFormats`, `exportCsv`, `exportJson`, `exportSql`) backed by `apiRequest` from `../../api/client`.
- **`downloadHelper.js`**: Browser Blob download utility (`triggerBlobDownload`).
- **`exports.css`**: Obsidian HUD styles for format cards, options form, code preview modal, and audit table.
