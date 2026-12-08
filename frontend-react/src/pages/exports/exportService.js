import { apiRequest } from '../../api/client';

/**
 * Fetch supported export formats and dialect metadata.
 */
export async function getExportFormats() {
  return apiRequest('/export');
}

/**
 * Fetch owner-scoped synthesis jobs available to export.
 */
export async function listExportableJobs(limit = 50) {
  return apiRequest(`/synthesis/jobs?view=summary&page=1&limit=${limit}`);
}

/**
 * Fetch owner-scoped compliance audit logs.
 */
export async function getAuditLogs(limit = 50) {
  return apiRequest(`/export/logs?limit=${limit}`);
}

/**
 * Export synthetic dataset as RFC-4180 CSV.
 * @param {Object} payload - { jobId, filename, delimiter }
 */
export async function exportCsv(payload) {
  return apiRequest('/export/csv', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Export synthetic dataset as structured JSON.
 * @param {Object} payload - { jobId, filename }
 */
export async function exportJson(payload) {
  return apiRequest('/export/json', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Export synthetic dataset as PostgreSQL DDL + INSERT statements.
 * @param {Object} payload - { jobId, tableName, dialect, filename, includeDropTable }
 */
export async function exportSql(payload) {
  return apiRequest('/export/sql', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
