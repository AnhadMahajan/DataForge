import { apiRequest } from '../../api/client';

export async function fetchDatasetsForLab() {
  const res = await apiRequest('/datasets?page=1&limit=25');
  return res?.datasets || res?.data || [];
}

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

export function buildLocalDemoResult(algorithm, sampleCount) {
  const contracts = ['Month-to-month', 'One year', 'Two year'];
  const generatedData = Array.from({ length: Math.min(sampleCount, 12) }, (_, idx) => {
    const tenure = Math.max(1, Math.round(6 + ((idx * 7) % 54)));
    const monthly = Number((24.5 + ((idx * 13.7) % 85)).toFixed(2));
    return {
      Tenure: tenure,
      MonthlyCharges: monthly,
      TotalCharges: Number((tenure * monthly).toFixed(2)),
      Contract: contracts[idx % contracts.length],
      SupportTickets: idx % 5,
      Churn: idx % 3 === 0 ? 1 : 0,
    };
  });

  return {
    mode: 'ILLUSTRATIVE_DEMO',
    job: { id: 'illustrative-fixture', algorithm, rowCount: generatedData.length, generatedData },
    audit: { ksPValueMean: null, ksPassedFraction: null, wassersteinMean: null, dcrPrivacyScore: null, nonDuplicateRate: null },
    tstr: { verdict: 'ILLUSTRATIVE_ONLY', benchmarkMode: 'DEMO' },
  };
}
