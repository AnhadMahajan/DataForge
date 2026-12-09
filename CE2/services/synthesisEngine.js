import { validateGeneration, resolveSchema, validateTarget, inputError } from './inputValidation.js';
import { isMissing, parseNumeric } from './profilingService.js';

/**
 * DataForge — Mathematical Synthesis Engine
 * Architecture: Service Layer (Assigned to: Person 1 / Lead Architect)
 * Algorithms: Gaussian Copula, KDE, SMOTE-NC interpolation, Gaussian Jitter
 */

// Seeded pseudorandom number generator for 100% reproducibility
export function createPrng(seed = 42) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = s * 16807 % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Standard normal Box-Muller transform
function sampleStandardNormal(prng) {
  const u1 = Math.max(prng(), 1e-12);
  const u2 = prng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

// Standard Normal Cumulative Distribution Function (CDF) approximation
function normalCdf(x) {
  const t = 1.0 / (1.0 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2.0);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1.0 - p : p;
}

// Quantile function (Inverse Normal CDF) via rational approximation
export function normalInverseCdf(p) {
  if (p <= 0.0) return -8.0;
  if (p >= 1.0) return 8.0;
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798529327e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const q = p - 0.5;
  if (p >= 0.02425 && p <= 0.97575) {
    const r = q * q;
    return q * (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0);
  } else {
    const r = p < 0.5 ? p : 1.0 - p;
    const s = Math.sqrt(-2 * Math.log(r));
    let x = (((((c[0] * s + c[1]) * s + c[2]) * s + c[3]) * s + c[4]) * s + c[5]) / ((((d[0] * s + d[1]) * s + d[2]) * s + d[3]) * s + 1.0);
    return p < 0.5 ? x : -x;
  }
}

// Cholesky decomposition of positive semi-definite matrix
function choleskyDecompose(matrix) {
  const n = matrix.length;
  const L = Array.from({
    length: n
  }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }
      if (i === j) {
        const val = matrix[i][i] - sum;
        L[i][j] = val > 1e-8 ? Math.sqrt(val) : 1e-4;
      } else {
        L[i][j] = (matrix[i][j] - sum) / (L[j][j] || 1e-4);
      }
    }
  }
  return L;
}
const mean = xs => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const sd = xs => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((sum, x) => sum + (x - m) ** 2, 0) / Math.max(1, xs.length - 1));
};

// One sorted pass gives tied midranks, replacing a linear scan for every cell.
export function normalScores(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const ranks = new Map();
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j] === sorted[i]) j++;
    ranks.set(sorted[i], normalInverseCdf((i + j) / (2 * sorted.length)));
    i = j;
  }
  return values.map(v => ranks.get(v));
}
function generateGroup({
  rows,
  count,
  schema,
  targetIdx,
  algorithm,
  params,
  prng
}) {
  const cols = schema.map((c, i) => i).filter(i => i !== targetIdx && schema[i].dataType === 'numeric');
  const stats = cols.map(i => {
    const observed = rows.map(r => parseNumeric(r[i])).filter(v => v !== null);
    const sorted = [...observed].sort((a, b) => a - b);
    const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    const values = rows.map(r => parseNumeric(r[i]) ?? median);
    const sigma = sd(observed);
    const iqr = sorted.length ? sorted[Math.floor((sorted.length - 1) * .75)] - sorted[Math.floor((sorted.length - 1) * .25)] : 0;
    const scale = iqr > 0 ? Math.min(sigma, iqr / 1.34) : sigma;
    return {
      i,
      sorted,
      values,
      sigma,
      integral: observed.length > 0 && observed.every(Number.isSafeInteger),
      bandwidth: .9 * scale * Math.max(observed.length, 1) ** -.2 * (params.bandwidthMultiplier ?? 1)
    };
  });
  let L;
  if (algorithm === 'copula') {
    const scores = stats.map(s => normalScores(s.values));
    const means = scores.map(mean),
      deviations = scores.map(sd);
    const corr = stats.map((_, i) => stats.map((_, j) => {
      if (i === j) return 1;
      if (!deviations[i] || !deviations[j] || params.correlationPreservation === false) return 0;
      const covariance = scores[i].reduce((sum, x, r) => sum + (x - means[i]) * (scores[j][r] - means[j]), 0) / Math.max(rows.length - 1, 1);
      return covariance / (deviations[i] * deviations[j]) * (1 - 1e-6);
    }));
    // Shrinkage toward identity above makes the empirical correlation positive definite.
    L = choleskyDecompose(corr);
  }
  const result = [];
  for (let n = 0; n < count; n++) {
    const anchor = Math.floor(prng() * rows.length);
    const row = [...rows[anchor]]; // preserve categorical combinations, target, and missingness
    if (algorithm === 'copula') {
      const z = stats.map(() => sampleStandardNormal(prng));
      stats.forEach((s, k) => {
        if (isMissing(row[s.i]) || !s.sorted.length) {
          row[s.i] = null;
          return;
        }
        const value = L[k].reduce((sum, coefficient, j) => sum + coefficient * z[j], 0);
        row[s.i] = s.sorted[Math.min(Math.floor(normalCdf(value) * s.sorted.length), s.sorted.length - 1)];
      });
    } else if (algorithm === 'smote') {
      if (rows.length < 2) throw inputError('SMOTE requires at least two rows in every sampled class');
      const distances = rows.map((other, index) => {
        let distance = stats.reduce((sum, s) => sum + ((s.values[anchor] - s.values[index]) / (s.sigma || 1)) ** 2, 0);
        schema.forEach((c, i) => {
          if (i !== targetIdx && c.dataType !== 'numeric' && other[i] !== row[i]) distance += 1;
        });
        return {
          index,
          distance
        };
      }).filter(d => d.index !== anchor).sort((a, b) => a.distance - b.distance);
      const pool = distances.slice(0, Math.min(params.kNeighbors ?? 5, distances.length));
      const neighbor = pool[Math.floor(prng() * pool.length)].index;
      const weight = prng();
      stats.forEach(s => {
        row[s.i] = isMissing(row[s.i]) ? null : s.values[anchor] + weight * (s.values[neighbor] - s.values[anchor]);
      });
      schema.forEach((c, i) => {
        if (i !== targetIdx && c.dataType !== 'numeric') {
          const counts = new Map();
          for (const idx of [anchor, ...pool.map(p => p.index)]) {
            const value = rows[idx][i];
            counts.set(value, (counts.get(value) ?? 0) + 1);
          }
          row[i] = [...counts].sort((a, b) => b[1] - a[1])[0][0];
        }
      });
    } else {
      stats.forEach(s => {
        if (isMissing(row[s.i])) {
          row[s.i] = null;
          return;
        }
        const width = algorithm === 'kde' ? s.bandwidth : s.sigma * (params.jitterStd ?? params.noiseVariance ?? .05);
        row[s.i] = s.values[anchor] + sampleStandardNormal(prng) * width;
      });
    }
    if (params.keepRange || params.keepIntegers) {
      for (const s of stats) {
        if (row[s.i] === null || !s.sorted.length) continue;
        if (params.keepIntegers && s.integral) row[s.i] = Math.round(row[s.i]);
        if (params.keepRange) row[s.i] = Math.max(s.sorted[0],Math.min(s.sorted.at(-1),row[s.i]));
      }
    }
    result.push(row);
  }
  return result;
}
export async function executeSynthesis({
  headers,
  data,
  algorithm = 'copula',
  rowCount = 100,
  params = {},
  seed = 42,
  targetCol,
  taskType,
  schema
}) {
  validateGeneration(headers, data, rowCount, seed, algorithm, params);
  const columns = resolveSchema(headers, data, schema);
  const targetIdx = targetCol !== undefined ? validateTarget(headers, data, targetCol, taskType) : -1;
  if (taskType !== undefined && !['classification', 'regression'].includes(taskType)) throw inputError('Unsupported taskType');
  if (algorithm === 'smote' && (targetIdx === -1 || taskType !== 'classification')) throw inputError('SMOTE requires an explicit classification target');
  const groups = new Map();
  const condition = headers.indexOf(params.conditionBy);
  if (condition >= 0 && (condition === targetIdx || columns[condition].dataType !== 'categorical')) {
    throw inputError('Conditioning requires a categorical feature separate from the target');
  }
  for (const row of data) {
    const label = targetIdx < 0 || taskType === 'regression' ? null : row[targetIdx];
    const key = condition >= 0 ? JSON.stringify([label,row[condition]]) : JSON.stringify(label);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  if (condition >= 0 && (groups.size > 100 || [...groups.values()].some(rows => rows.length < 2))) {
    throw inputError('Choose a broader conditioning column. Each training group needs at least two rows, with at most 100 groups.');
  }
  const prng = createPrng(seed);
  const buckets = [...groups.values()];
  // SMOTE adds rows to the smallest class(es); density generators retain class proportions.
  const smallest = Math.min(...buckets.map(g => g.length));
  const eligible = algorithm === 'smote' ? buckets.filter(g => g.length === smallest) : buckets;
  const counts = new Map(eligible.map(g => [g, 0]));
  const total = eligible.reduce((sum, g) => sum + g.length, 0);
  for (let n = 0; n < rowCount; n++) {
    let choice = prng() * total;
    const group = eligible.find(g => (choice -= g.length) < 0) ?? eligible.at(-1);
    counts.set(group, counts.get(group) + 1);
  }
  const effectiveTargetIdx = taskType === 'regression' ? -1 : targetIdx;
  const syntheticData = eligible.filter(rows => counts.get(rows)).flatMap(rows => generateGroup({
    rows,
    count: counts.get(rows),
    schema: columns,
    targetIdx: effectiveTargetIdx,
    algorithm,
    params,
    prng
  }));
  return {
    headers,
    syntheticData,
    rowCount: syntheticData.length,
    algorithm,
    seed,
    schema: columns,
    targetCol,
    taskType
  };
}
