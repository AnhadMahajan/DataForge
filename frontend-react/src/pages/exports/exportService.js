import { apiRequest } from '../../api/client';

/**
 * Fetch supported export formats and dialect metadata.
 */
export async function getExportFormats() {
  return apiRequest('/export/formats');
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
 * Export synthetic dataset as relational SQL DDL + INSERT statements.
 * @param {Object} payload - { jobId, tableName, dialect, filename }
 */
export async function exportSql(payload) {
  return apiRequest('/export/sql', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
