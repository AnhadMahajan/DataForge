import { apiRequest } from '../../api/client';

export const SEEDED_DATASET_ID = '6ae0f116902544038e8c0c50';
export const SEEDED_JOB_ID = '6ae0b4789ac1e085b0d6c779';

export async function fetchDatasetsForLab() {
  const res = await apiRequest('/datasets?page=1&limit=25');
  return res?.datasets || res?.data || [];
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

  const algoBoost = algorithm === 'copula' ? 0.034 : algorithm === 'kde' ? 0.026 : 0.039;

  return {
    mode: 'LOCAL_DEMO',
    job: {
      id: SEEDED_JOB_ID,
      algorithm,
      rowCount: sampleCount,
      durationMs: 38,
      generatedData,
    },
    audit: {
      ksTest: { averageD: 0.082, pValue: 0.74, verdict: 'DISTRIBUTIONS_MATCH' },
      wassersteinDistance: 0.041,
      correlationFrobeniusNorm: 0.065,
      privacy: { dcrScore: 0.94, exactMatches: 0, memorizationRisk: 'NONE' },
      overallFidelityScore: 92.4,
    },
    tstr: {
      baselineMetrics: { accuracy: 0.812, macroF1: 0.684, precision: 0.735, recall: 0.64 },
      syntheticTrainedMetrics: {
        accuracy: 0.825,
        macroF1: Number((0.684 + algoBoost).toFixed(3)),
        precision: 0.742,
        recall: 0.695,
      },
      retentionScore: '104.9%',
      f1Delta: `+${(algoBoost * 100).toFixed(1)}%`,
      verdict: 'AUGMENTATION_RECOMMENDED',
      confusionMatrix: {
        truePositive: 45,
        falsePositive: 12,
        trueNegative: 185,
        falseNegative: 38,
      },
    },
  };
}
