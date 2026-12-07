import { createHash } from 'node:crypto';
import { createPrng, executeSynthesis } from './synthesisEngine.js';
import { inputError, validateMatrix, validateTarget, integer, checkWork, resolveSchema } from './inputValidation.js';
import { parseNumeric, isMissing } from './profilingService.js';
export function stratifiedSplit(headers, rows, targetCol, testSize, seed) {
  if (!Number.isFinite(testSize) || testSize <= 0 || testSize >= 1) throw inputError('testSize must be in (0, 1)');
  integer(seed, 'seed', 1, 2147483646);
  const targetIdx = validateTarget(headers, rows, targetCol, 'classification');
  const groups = new Map();
  rows.forEach((row, i) => {
    const key = JSON.stringify(row[targetIdx]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  });
  const random = createPrng(seed),
    trainIndices = [],
    testIndices = [];
  for (const indices of groups.values()) {
    if (indices.length < 2) throw inputError('Each class needs at least two records for a stratified holdout');
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const count = Math.max(1, Math.min(indices.length - 1, Math.floor(indices.length * testSize)));
    indices.forEach((index, position) => {
      (position < count ? testIndices : trainIndices).push(index);
    });
  }
  return {
    trainIndices,
    testIndices
  };
}
export function fitPreprocessor(headers, trainRows, targetCol, schema) {
  const columns = resolveSchema(headers, trainRows, schema);
  const featureIndices = headers.map((_, i) => i).filter(i => headers[i] !== targetCol);
  const transforms = featureIndices.map(i => {
    if (columns[i].dataType === 'numeric') {
      const values = trainRows.map(r => parseNumeric(r[i])).filter(v => v !== null).sort((a, b) => a - b);
      const median = values[Math.floor(values.length / 2)] ?? 0;
      const mean = values.reduce((a, b) => a + b, 0) / (values.length || 1);
      const std = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(values.length - 1, 1)) || 1;
      return {
        width: 2,
        apply: row => [((parseNumeric(row[i]) ?? median) - mean) / std, isMissing(row[i]) ? 1 : 0]
      };
    }
    const keys = [...new Set(trainRows.map(r => JSON.stringify(r[i])))].sort();
    if (keys.length > 100) throw inputError(`Feature ${headers[i]} has over 100 categories; remove identifier columns or reduce cardinality`);
    return {
      width: keys.length + 1,
      apply: row => {
        const key = JSON.stringify(row[i]);
        return [...keys.map(k => k === key ? 1 : 0), keys.includes(key) ? 0 : 1];
      }
    };
  });
  const width = transforms.reduce((s, t) => s + t.width, 0);
  if (width > 1000) throw inputError('Encoded feature limit exceeded');
  return {
    schema: columns,
    width,
    transform: rows => rows.map(row => transforms.flatMap(t => t.apply(row)))
  };
}
function predict(train, labels, queries, classes) {
  return queries.map(query => {
    const best = [];
    train.forEach((row, index) => {
      const distance = row.reduce((s, v, i) => s + (v - query[i]) ** 2, 0);
      best.push({
        distance,
        index
      });
      best.sort((a, b) => a.distance - b.distance || a.index - b.index);
      if (best.length > 3) best.pop();
    });
    const votes = new Map(classes.map(c => [c, 0]));
    best.forEach(b => votes.set(labels[b.index], votes.get(labels[b.index]) + 1));
    return [...votes].sort((a, b) => b[1] - a[1])[0][0];
  });
}
export function evaluatePredictions(actual, predicted, classes) {
  const positions = new Map(classes.map((c, i) => [c, i]));
  const confusionMatrix = classes.map(() => classes.map(() => 0));
  actual.forEach((label, i) => confusionMatrix[positions.get(label)][positions.get(predicted[i])]++);
  let correct = 0,
    precision = 0,
    recall = 0,
    f1 = 0;
  classes.forEach((_, i) => {
    const tp = confusionMatrix[i][i];
    correct += tp;
    const predictedCount = confusionMatrix.reduce((s, r) => s + r[i], 0),
      actualCount = confusionMatrix[i].reduce((a, b) => a + b, 0);
    const p = predictedCount ? tp / predictedCount : 0,
      r = actualCount ? tp / actualCount : 0;
    precision += p;
    recall += r;
    f1 += p + r ? 2 * p * r / (p + r) : 0;
  });
  return {
    accuracy: correct / actual.length,
    f1: f1 / classes.length,
    precision: precision / classes.length,
    recall: recall / classes.length,
    confusionMatrix
  };
}

// This entry point owns the split AND synthesis. Pre-generated rows cannot establish provenance.
export async function executeTstrBenchmark({
  headers,
  realData,
  syntheticData,
  targetCol,
  taskType,
  modelType = 'knn',
  testSize = .25,
  seed = 42,
  algorithm = 'copula',
  rowCount = 100,
  params = {},
  schema
}) {
  if (syntheticData !== undefined) throw inputError('TSTR generates its own training data; pre-generated syntheticData is not accepted');
  if (modelType !== 'knn') throw inputError('Only modelType knn is supported');
  validateMatrix(headers, realData, 'realData');
  const targetIdx = validateTarget(headers, realData, targetCol, taskType);
  const {
    trainIndices,
    testIndices
  } = stratifiedSplit(headers, realData, targetCol, testSize, seed);
  const trainRows = trainIndices.map(i => realData[i]),
    testRows = testIndices.map(i => realData[i]);
  const preprocessing = fitPreprocessor(headers, trainRows, targetCol, schema);
  checkWork(testRows.length * (trainRows.length * (algorithm === 'smote' ? 2 : 1) + rowCount) * preprocessing.width);
  const generated = await executeSynthesis({
    headers,
    data: trainRows,
    algorithm,
    rowCount,
    params,
    seed,
    targetCol,
    taskType,
    schema: preprocessing.schema
  });
  const modelRows = algorithm === 'smote' ? [...trainRows, ...generated.syntheticData] : generated.syntheticData;
  const classes = [...new Set(trainRows.map(r => JSON.stringify(r[targetIdx])))].sort();
  const actual = testRows.map(r => JSON.stringify(r[targetIdx]));
  const queries = preprocessing.transform(testRows);
  const baseline = evaluatePredictions(actual, predict(preprocessing.transform(trainRows), trainRows.map(r => JSON.stringify(r[targetIdx])), queries, classes), classes);
  const synthetic = evaluatePredictions(actual, predict(preprocessing.transform(modelRows), modelRows.map(r => JSON.stringify(r[targetIdx])), queries, classes), classes);
  const macroF1Lift = synthetic.f1 - baseline.f1;
  return {
    targetColumn: targetCol,
    taskType,
    modelType,
    baselineAccuracy: baseline.accuracy,
    baselineF1: baseline.f1,
    syntheticAccuracy: synthetic.accuracy,
    syntheticF1: synthetic.f1,
    macroF1Lift,
    deltaF1: macroF1Lift,
    tstrRetention: baseline.accuracy > 0 ? 100 * synthetic.accuracy / baseline.accuracy : null,
    baseline,
    synthetic,
    classes: classes.map(c => JSON.parse(c)),
    confusionMatrix: synthetic.confusionMatrix,
    verdict: 'EXPLORATORY',
    benchmarkMode: algorithm === 'smote' ? 'AUGMENTED_TRTR' : 'TSTR',
    runs: 1,
    testSize,
    actualTestFraction: testRows.length / realData.length,
    testSampleCount: testRows.length,
    realTrainSampleCount: trainRows.length,
    trainSampleCount: modelRows.length,
    provenance: {
      version: 2,
      datasetHash: createHash('sha256').update(JSON.stringify({
        headers,
        realData
      })).digest('hex'),
      trainIndices,
      testIndices,
      seed,
      algorithm,
      params,
      rowCount,
      targetCol,
      taskType,
      schema: preprocessing.schema
    },
    generated,
    trainRows
  };
}
