import { apiRequest } from '../../api/client';

/**
 * Fetch paginated list of datasets with optional search filter.
 *
 * @param {number} [page=1]
 * @param {number} [limit=20]
 * @param {string} [search='']
 * @returns {Promise<{ success: boolean, count: number, total: number, page: number, pages: number, data: Array }>}
 */
export async function listDatasets(page = 1, limit = 20, search = '') {
  const params = new URLSearchParams();
  if (page) params.set('page', String(page));
  if (limit) params.set('limit', String(limit));
  if (search && typeof search === 'string' && search.trim()) {
    params.set('search', search.trim());
  }

  const query = params.toString() ? `?${params.toString()}` : '';
  return apiRequest(`/datasets${query}`, {
    method: 'GET',
  });
}

/**
 * Get a single dataset by ID with sample preview slice and detailed column statistics.
 *
 * @param {string} id
 * @param {number} [rows=20]
 * @param {number} [offset=0]
 * @returns {Promise<{ success: boolean, data: Object }>}
 */
export async function getDatasetById(id, rows = 20, offset = 0) {
  if (!id) {
    throw new Error('Dataset ID is required');
  }

  const params = new URLSearchParams();
  if (rows) params.set('rows', String(rows));
  if (offset) params.set('offset', String(offset));

  const query = params.toString() ? `?${params.toString()}` : '';
  return apiRequest(`/datasets/${id}${query}`, {
    method: 'GET',
  });
}

/**
 * Upload a CSV or JSON file to parse, auto-profile schema, and ingest into MongoDB.
 * Accepts either a FormData instance, an object with { file, name, targetColumn },
 * or a raw File object.
 *
 * @param {FormData|{ file: File, name?: string, targetColumn?: string }|File} payload
 * @returns {Promise<{ success: boolean, data: Object }>}
 */
export async function uploadDataset(payload) {
  let body;

  if (payload instanceof FormData) {
    body = payload;
  } else if (payload && typeof payload === 'object' && payload.file) {
    const formData = new FormData();
    formData.append('file', payload.file);
    if (payload.name && typeof payload.name === 'string') {
      formData.append('name', payload.name.trim());
    }
    if (payload.targetColumn && typeof payload.targetColumn === 'string') {
      formData.append('targetColumn', payload.targetColumn.trim());
    }
    body = formData;
  } else if (payload instanceof File) {
    const formData = new FormData();
    formData.append('file', payload);
    body = formData;
  } else {
    // Fallback for JSON body
    body = JSON.stringify(payload);
  }

  return apiRequest('/datasets/upload', {
    method: 'POST',
    body,
  });
}

/**
 * Delete a dataset by ID.
 *
 * @param {string} id
 * @returns {Promise<{ success: boolean, message?: string }>}
 */
export async function importSampleDataset() {
  return apiRequest('/datasets/sample', {
    method: 'POST',
  });
}

export async function updateDatasetTarget(id, targetColumn) {
  if (!id) {
    throw new Error('Dataset ID is required');
  }

  return apiRequest(`/datasets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ targetColumn }),
  });
}

export async function deleteDataset(id) {
  if (!id) {
    throw new Error('Dataset ID is required for deletion');
  }

  return apiRequest(`/datasets/${id}`, {
    method: 'DELETE',
  });
}

export default {
  listDatasets,
  getDatasetById,
  uploadDataset,
  importSampleDataset,
  updateDatasetTarget,
  deleteDataset,
};
