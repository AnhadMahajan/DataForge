import { isMissing, parseNumeric } from './profilingService.js';
export function inputError(message, status = 400) {
  return Object.assign(new Error(message), {
    status
  });
}
function limit(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}
export function integer(value, name, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw inputError(`${name} must be an integer between ${min} and ${max}`);
  }
  return value;
}
export function validateMatrix(headers, rows, name = 'data') {
  if (!Array.isArray(headers) || !headers.length || headers.length > 100 || headers.some(h => typeof h !== 'string' || !h.trim() || h.length > 200) || new Set(headers).size !== headers.length) throw inputError('Provide 1–100 unique, nonempty column names');
  if (!Array.isArray(rows) || !rows.length || rows.length * headers.length > limit('MAX_INPUT_CELLS', 500000)) {
    throw inputError(`${name} must be nonempty and within MAX_INPUT_CELLS`);
  }
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== headers.length || row.some(v => v !== null && !(typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number' && Number.isFinite(v)))) {
      throw inputError(`${name} must contain rectangular rows of finite scalar values or null`);
    }
    if (row.some(v => typeof v === 'number' && Math.abs(v) > 1e100)) {
      throw inputError('Numeric magnitude exceeds the supported range');
    }
  }
}
export function checkWork(work) {
  if (!Number.isFinite(work) || work > limit('MAX_COMPUTE_WORK', 20000000)) {
    throw inputError('Request exceeds MAX_COMPUTE_WORK; use a smaller sample', 413);
  }
}
export function validateGeneration(headers, rows, rowCount, seed, algorithm, params = {}) {
  validateMatrix(headers, rows);
  integer(rowCount, 'rowCount', 1, limit('MAX_OUTPUT_ROWS', 10000));
  integer(seed, 'seed', 1, 2147483646);
  if (rowCount * headers.length > limit('MAX_OUTPUT_CELLS', 500000)) throw inputError('Output cell limit exceeded', 413);
  const cellBytes = headers.map((_, i) => rows.reduce((max, row) => Math.max(max, Buffer.byteLength(JSON.stringify(row[i]))), 32));
  const estimatedBytes = rowCount * (16 * headers.length + cellBytes.reduce((a, b) => a + b, 0));
  if (estimatedBytes > limit('MAX_OUTPUT_BYTES', 2 * 1024 * 1024)) throw inputError('Estimated output exceeds MAX_OUTPUT_BYTES', 413);
  if (!['copula', 'kde', 'smote', 'gaussian_jitter'].includes(algorithm)) throw inputError('Unsupported algorithm');
  if (!params || typeof params !== 'object' || Array.isArray(params)) throw inputError('params must be an object');
  const supported = new Set(['kNeighbors', 'jitterStd', 'noiseVariance', 'bandwidthMultiplier', 'correlationPreservation', 'conditionBy', 'keepRange', 'keepIntegers']);
  if (Object.keys(params).some(key => !supported.has(key))) throw inputError('Unsupported synthesis parameter');
  if (params.conditionBy !== undefined && (algorithm !== 'copula' || !headers.includes(params.conditionBy))) throw inputError('Choose an existing column for conditional copula sampling');
  for (const key of ['keepRange','keepIntegers']) {
    if (params[key] !== undefined && typeof params[key] !== 'boolean') throw inputError(key + ' must be boolean');
  }
  if (params.correlationPreservation !== undefined && typeof params.correlationPreservation !== 'boolean') throw inputError('correlationPreservation must be boolean');
  integer(params.kNeighbors ?? 5, 'kNeighbors', 1, 100);
  const noise = params.jitterStd ?? params.noiseVariance ?? 0.05;
  if (!Number.isFinite(noise) || noise < 0 || noise > 1) throw inputError('Noise standard deviation must be between 0 and 1');
  if (params.bandwidthMultiplier !== undefined && (!Number.isFinite(params.bandwidthMultiplier) || params.bandwidthMultiplier <= 0 || params.bandwidthMultiplier > 10)) throw inputError('bandwidthMultiplier must be in (0, 10]');
  checkWork(algorithm === 'smote' ? rowCount * rows.length * (headers.length + Math.log2(rows.length + 1)) : (rows.length + rowCount) * headers.length ** 2);
}
export function resolveSchema(headers, rows, schema) {
  if (schema !== undefined && (!Array.isArray(schema) || schema.length !== headers.length)) throw inputError('Schema must match headers');
  return headers.map((name, i) => {
    const values = rows.map(r => r[i]).filter(v => !isMissing(v));
    const declared = schema?.[i];
    if (declared && (declared.name !== name || !['numeric', 'categorical', 'datetime'].includes(declared.dataType))) throw inputError('Invalid column schema');
    const dataType = declared?.dataType ?? (values.length && values.every(v => parseNumeric(v) !== null) ? 'numeric' : 'categorical');
    if (dataType === 'numeric' && values.some(v => parseNumeric(v) === null || Math.abs(parseNumeric(v)) > 1e100)) throw inputError(`Invalid numeric value in ${name}`);
    return {
      name,
      dataType
    };
  });
}
export function validateTarget(headers, rows, targetCol, taskType) {
  if (!['classification', 'regression'].includes(taskType)) throw inputError('taskType must be classification or regression');
  const index = headers.indexOf(targetCol);
  if (index < 0 || headers.length < 2) throw inputError('Select a target column and at least one feature');
  const labels = rows.map(r => r[index]);
  if (labels.some(isMissing)) throw inputError('Target labels cannot be missing');
  if (taskType === 'classification') {
    const classes = new Set(labels.map(v => JSON.stringify(v)));
    if (classes.size < 2 || classes.size > 50) throw inputError('Classification requires 2–50 classes');
  } else {
    const nums = labels.map(parseNumeric);
    if (nums.some(v => v === null)) throw inputError('Regression target must contain finite numeric values');
    if (new Set(nums).size < 2) throw inputError('Regression target requires at least two distinct numeric values');
  }
  return index;
}
