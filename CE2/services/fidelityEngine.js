import { validateMatrix, resolveSchema, checkWork } from './inputValidation.js';
import { parseNumeric, isMissing } from './profilingService.js';
export function computeTwoSampleKS(a, b) {
  if (!a.length || !b.length) return {
    dStat: null,
    pVal: null,
    passed: null
  };
  const x = [...a].sort((a, b) => a - b),
    y = [...b].sort((a, b) => a - b);
  let i = 0,
    j = 0,
    dStat = 0;
  while (i < x.length || j < y.length) {
    const value = Math.min(x[i] ?? Infinity, y[j] ?? Infinity);
    while (i < x.length && x[i] === value) i++;
    while (j < y.length && y[j] === value) j++;
    dStat = Math.max(dStat, Math.abs(i / x.length - j / y.length));
  }
  // Continuous-distribution asymptotics are not calibrated for ties or tiny samples.
  const ties = new Set([...x, ...y]).size < x.length + y.length;
  let pVal = null;
  if (!ties && Math.min(x.length, y.length) >= 20) {
    const en = Math.sqrt(x.length * y.length / (x.length + y.length));
    const lambda = (en + .12 + .11 / en) * dStat;
    if (lambda < .2) pVal = 1;else {
      let sum = 0;
      for (let k = 1; k <= 100; k++) sum += (-1) ** (k - 1) * Math.exp(-2 * k * k * lambda * lambda);
      pVal = Math.max(0, Math.min(1, 2 * sum));
    }
  }
  return {
    dStat,
    pVal,
    passed: pVal === null ? null : pVal >= .05
  };
}
export function computeWasserstein1D(a, b) {
  if (!a.length || !b.length) return null;
  const x = [...a].sort((a, b) => a - b),
    y = [...b].sort((a, b) => a - b);
  let i = 0,
    j = 0,
    last = Math.min(x[0], y[0]),
    area = 0;
  while (i < x.length || j < y.length) {
    const v = Math.min(x[i] ?? Infinity, y[j] ?? Infinity);
    area += Math.abs(i / x.length - j / y.length) * (v - last);
    while (i < x.length && x[i] === v) i++;
    while (j < y.length && y[j] === v) j++;
    last = v;
  }
  return area;
}
const avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
function covariance(matrix) {
  if (matrix.length < 2 || !matrix[0].length) return null;
  const means = matrix[0].map((_, c) => avg(matrix.map(r => r[c])));
  return means.map((_, i) => means.map((_, j) => matrix.reduce((sum, r) => sum + (r[i] - means[i]) * (r[j] - means[j]), 0) / (matrix.length - 1)));
}
export async function auditDatasetFidelity({
  headers,
  realData,
  syntheticData,
  schema
}) {
  validateMatrix(headers, realData, 'realData');
  validateMatrix(headers, syntheticData, 'syntheticData');
  checkWork(realData.length * syntheticData.length * headers.length + (realData.length + syntheticData.length) * headers.length ** 2);
  const columns = resolveSchema(headers, realData, schema);
  resolveSchema(headers, syntheticData, columns);
  const numeric = columns.map((c, i) => c.dataType === 'numeric' ? i : -1).filter(i => i >= 0);
  const stats = numeric.map(i => {
    const values = realData.map(r => parseNumeric(r[i])).filter(v => v !== null);
    const mean = avg(values) ?? 0;
    const std = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(values.length - 1, 1)) || 1;
    return {
      i,
      mean,
      std
    };
  });
  const columnMetrics = columns.map((col, i) => {
    const missingReal = realData.filter(r => isMissing(r[i])).length / realData.length;
    const missingSynthetic = syntheticData.filter(r => isMissing(r[i])).length / syntheticData.length;
    if (col.dataType !== 'numeric') {
      const frequencies = rows => {
        const m = new Map();
        for (const r of rows) {
          const key = JSON.stringify(r[i]);
          m.set(key, (m.get(key) ?? 0) + 1 / rows.length);
        }
        return m;
      };
      const a = frequencies(realData),
        b = frequencies(syntheticData);
      const totalVariation = [...new Set([...a.keys(), ...b.keys()])].reduce((s, k) => s + Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0)), 0) / 2;
      const keys = [...new Set([...a.keys(), ...b.keys()])].sort((x,y) =>
        ((a.get(y) ?? 0) + (b.get(y) ?? 0)) - ((a.get(x) ?? 0) + (b.get(x) ?? 0)));
      const distribution = keys.slice(0,8).map(k => ({
        label:String(JSON.parse(k) ?? '(missing)').slice(0,80), source:a.get(k) ?? 0, generated:b.get(k) ?? 0
      }));
      if (keys.length > 8) distribution.push({ label:'Remaining categories',
        source:keys.slice(8).reduce((sum,k)=>sum+(a.get(k)??0),0),
        generated:keys.slice(8).reduce((sum,k)=>sum+(b.get(k)??0),0) });
      return {
        column: col.name,
        dataType: col.dataType,
        totalVariation,
        distribution,
        missingReal,
        missingSynthetic
      };
    }
    const a = realData.map(r => parseNumeric(r[i])).filter(v => v !== null);
    const b = syntheticData.map(r => parseNumeric(r[i])).filter(v => v !== null);
    const ks = computeTwoSampleKS(a, b);
    const lo=Math.min(a.reduce((m,x)=>Math.min(m,x),Infinity),b.reduce((m,x)=>Math.min(m,x),Infinity));
    const hi=Math.max(a.reduce((m,x)=>Math.max(m,x),-Infinity),b.reduce((m,x)=>Math.max(m,x),-Infinity));
    const bins = lo === Infinity ? 0 : lo===hi ? 1 : 8;
    const distribution=Array.from({length:bins},(_,j)=>({
      label:lo===hi ? String(lo) : [lo+(hi-lo)*j/bins,lo+(hi-lo)*(j+1)/bins].map(x=>Number(x.toPrecision(4))).join(' – '),
      source:0, generated:0
    }));
    function bucket(values,key,total) {
      for (const x of values) {
        const j=bins===1 ? 0 : Math.min(bins-1,Math.floor((x-lo)/(hi-lo)*bins));
        distribution[j][key]+=1/total;
      }
    }
    bucket(a,'source',realData.length);
    bucket(b,'generated',syntheticData.length);
    if (missingReal || missingSynthetic) distribution.push({ label:'Missing',source:missingReal,generated:missingSynthetic });
    return {
      column: col.name,
      dataType: 'numeric',
      ksStat: ks.dStat,
      distribution,
      ksPVal: ks.pVal,
      passed: ks.passed,
      wasserstein: computeWasserstein1D(a, b),
      missingReal,
      missingSynthetic
    };
  });
  const normalized = rows => rows.filter(r => numeric.every(i => parseNumeric(r[i]) !== null)).map(r => stats.map(s => (parseNumeric(r[s.i]) - s.mean) / s.std));
  const a = covariance(normalized(realData)),
    b = covariance(normalized(syntheticData));
  const covarianceFrobeniusNorm = a && b ? Math.sqrt(a.reduce((sum, row, i) => sum + row.reduce((s, v, j) => s + (v - b[i][j]) ** 2, 0), 0)) : null;
  const realRows = new Set(realData.map(r => JSON.stringify(r)));
  const exactDuplicateCount = syntheticData.filter(r => realRows.has(JSON.stringify(r))).length;
  const scales = new Map(stats.map(s => [s.i, s.std]));
  let totalDistance = 0;
  for (const synth of syntheticData) {
    let closest = Infinity;
    for (const real of realData) {
      let distance = 0;
      for (let i = 0; i < headers.length; i++) {
        const sm = isMissing(synth[i]),
          rm = isMissing(real[i]);
        if (sm || rm) distance += sm === rm ? 0 : 1;else if (scales.has(i)) distance += ((parseNumeric(synth[i]) - parseNumeric(real[i])) / scales.get(i)) ** 2;else distance += synth[i] === real[i] ? 0 : 1;
      }
      closest = Math.min(closest, Math.sqrt(distance / headers.length));
    }
    totalDistance += closest;
  }
  const measured = columnMetrics.filter(m => m.ksPVal !== null && m.ksPVal !== undefined);
  return {
    ksPValueMean: avg(measured.map(m => m.ksPVal)),
    ksPassedFraction: measured.length ? measured.filter(m => m.passed).length / measured.length : null,
    ksEvaluatedColumns: measured.length,
    wassersteinMean: avg(columnMetrics.map(m => m.wasserstein).filter(v => v !== null && v !== undefined)),
    covarianceFrobeniusNorm,
    dcrPrivacyScore: totalDistance / syntheticData.length,
    distanceMethod: 'root-mean-square standardized numeric / categorical mismatch',
    exactDuplicateCount,
    nonDuplicateRate: 100 * (1 - exactDuplicateCount / syntheticData.length),
    privacyGuarantee: false,
    columnMetrics
  };
}
