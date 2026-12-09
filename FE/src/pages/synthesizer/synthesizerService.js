import { apiRequest } from '../../api/client';

export async function fetchDatasetPreview(id, rows = 100) {
  if (!id) return null;
  const res = await apiRequest(`/datasets/${id}?rows=${rows}&offset=0`);
  return res?.data || null;
}

export async function fetchSynthesisJobs(limit = 20) {
  const res = await apiRequest(`/synthesis/jobs?page=1&limit=${limit}`);
  return res?.data || [];
}

export async function deleteSynthesisJob(id) {
  return apiRequest(`/synthesis/jobs/${id}`, { method: 'DELETE' });
}

export async function fetchEvaluationReports() {
  const res = await apiRequest('/evaluation/reports');
  return res?.data || [];
}

export async function deleteEvaluationReport(id) {
  return apiRequest(`/evaluation/reports/${id}`, { method: 'DELETE' });
}

export async function runSynthesisJob(payload) {
  return apiRequest('/synthesis/run', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function runFidelityAudit(payload) {
  return apiRequest('/evaluation/audit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function runTstrBenchmark(payload) {
  return apiRequest('/evaluation/tstr', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
