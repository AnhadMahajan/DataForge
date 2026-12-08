import { createHash } from 'node:crypto';
import { createPrng, executeSynthesis } from './synthesisEngine.js';
import { inputError, validateMatrix, validateTarget, integer, checkWork, resolveSchema } from './inputValidation.js';
import { parseNumeric, isMissing } from './profilingService.js';
import { fitDecisionTree, treeSettings } from './decisionTree.js';
export function randomSplit(rowCount, testSize, seed) {
  if (!Number.isFinite(testSize) || testSize <= 0 || testSize >= 1) throw inputError('testSize must be in (0, 1)');
  integer(seed, 'seed', 1, 2147483646);
  if (rowCount < 4) throw inputError('At least 4 rows are required for a regression holdout split');
  const indices = Array.from({ length: rowCount }, (_, i) => i);
  const random = createPrng(seed);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const count = Math.max(1, Math.min(rowCount - 2, Math.floor(rowCount * testSize)));
  return {
    testIndices: indices.slice(0, count),
    trainIndices: indices.slice(count)
  };
}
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
    featureNames: transforms.flatMap((t,i) => Array(t.width).fill(headers[featureIndices[i]])),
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

function predictRegression(train, targets, queries) {
  return queries.map(query => {
    const best = [];
    train.forEach((row, index) => {
      const distance = row.reduce((s, v, i) => s + (v - query[i]) ** 2, 0);
      best.push({ distance, index });
      best.sort((a, b) => a.distance - b.distance || a.index - b.index);
      if (best.length > 3) best.pop();
    });
    const k = best.length || 1;
    return best.reduce((sum, b) => sum + targets[b.index], 0) / k;
  });
}
export function evaluateRegressionPredictions(actual, predicted) {
  const n = actual.length || 1;
  const meanY = actual.reduce((s, v) => s + v, 0) / n;
  let sse = 0;
  let sst = 0;
  let absErr = 0;
  const absoluteErrors = [];
  for (let i = 0; i < actual.length; i++) {
    const err = actual[i] - predicted[i];
    sse += err * err;
    absErr += Math.abs(err);
    absoluteErrors.push(Math.abs(err));
    const diff = actual[i] - meanY;
    sst += diff * diff;
  }
  const mse = sse / n;
  absoluteErrors.sort((a,b) => a-b);
  function percentile(q) {
    const index = (absoluteErrors.length-1)*q;
    const lower = Math.floor(index);
    return absoluteErrors[lower] + (index-lower)*(absoluteErrors[Math.ceil(index)]-absoluteErrors[lower]);
  }
  return {
    medianAbsoluteError: percentile(.5),
    p90AbsoluteError: percentile(.9),
    rmse: Math.sqrt(mse),
    mae: absErr / n,
    r2: sst > 0 ? 1 - sse / sst : (sse === 0 ? 1 : 0)
  };
}
function meanAndStd(values) {
  if (!values.length) return { mean: null, std: null };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (values.length === 1) return { mean, std: 0 };
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1);
  return { mean, std: Math.sqrt(variance) };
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
  runs = 1,
  algorithm = 'copula',
  rowCount = 100,
  params = {},
  schema
}) {
  if (syntheticData !== undefined) throw inputError('TSTR generates its own training data; pre-generated syntheticData is not accepted');
  if (!['knn','decision_tree'].includes(modelType)) throw inputError('Supported benchmark models are knn and decision_tree');
  integer(runs, 'runs', 1, 5);
  validateMatrix(headers, realData, 'realData');
  const targetIdx = validateTarget(headers, realData, targetCol, taskType);
  const datasetHash = createHash('sha256').update(JSON.stringify({ headers, realData })).digest('hex');

  const splitResults = [];
  for (let r = 0; r < runs; r++) {
    const splitSeed = seed + r;
    const {
      trainIndices,
      testIndices
    } = taskType === 'classification'
      ? stratifiedSplit(headers, realData, targetCol, testSize, splitSeed)
      : randomSplit(realData.length, testSize, splitSeed);
    const trainRows = trainIndices.map(i => realData[i]);
    const testRows = testIndices.map(i => realData[i]);
    const preprocessing = fitPreprocessor(headers, trainRows, targetCol, schema);
    const fitRows = trainRows.length * (algorithm === 'smote' ? 2 : 1) + rowCount;
    const effort = modelType === 'decision_tree'
      ? treeSettings.maxDepth * (fitRows * Math.ceil(Math.log2(fitRows + 1)) * preprocessing.width + 2 * testRows.length)
      : testRows.length * fitRows * preprocessing.width;
    checkWork((r + 1) * effort);
    const generated = await executeSynthesis({
      headers,
      data: trainRows,
      algorithm,
      rowCount,
      params,
      seed: splitSeed,
      targetCol,
      taskType,
      schema: preprocessing.schema
    });
    const modelRows = algorithm === 'smote' ? [...trainRows, ...generated.syntheticData] : generated.syntheticData;
    const trainX = preprocessing.transform(trainRows);
    const modelX = preprocessing.transform(modelRows);
    const queries = preprocessing.transform(testRows);
    const importance = {};
    function predictArm(x, labels, classes, arm) {
      if (modelType === 'knn') return classes ? predict(x, labels, queries, classes) : predictRegression(x, labels, queries);
      const tree = fitDecisionTree(x, labels, Boolean(classes));
      if (r === 0) {
        const gains = new Map();
        tree.gainByFeature.forEach((gain,i) => {
          const name = preprocessing.featureNames[i];
          gains.set(name, (gains.get(name) ?? 0) + gain);
        });
        const total = tree.gainByFeature.reduce((sum,gain) => sum + gain, 0);
        importance[arm] = [...gains].map(([column,gain]) => ({ column, share:total ? gain/total : 0 }))
          .sort((a,b) => b.share-a.share);
      }
      return tree.predict(queries);
    }

    if (taskType === 'classification') {
      const classes = [...new Set(trainRows.map(row => JSON.stringify(row[targetIdx])))].sort();
      const actual = testRows.map(row => JSON.stringify(row[targetIdx]));
      const baseline = evaluatePredictions(actual, predictArm(trainX, trainRows.map(row => JSON.stringify(row[targetIdx])), classes, 'baseline'), classes);
      const synthetic = evaluatePredictions(actual, predictArm(modelX, modelRows.map(row => JSON.stringify(row[targetIdx])), classes, 'generated'), classes);
      splitResults.push({
        splitSeed,
        trainIndices,
        testIndices,
        trainRows,
        testRows,
        modelRows,
        preprocessing,
        generated,
        baseline,
        synthetic,
        classes: classes.map(c => JSON.parse(c)),
        macroF1Lift: synthetic.f1 - baseline.f1,
        importance,
        tstrRetention: baseline.accuracy > 0 ? 100 * synthetic.accuracy / baseline.accuracy : null
      });
    } else {
      const actual = testRows.map(row => parseNumeric(row[targetIdx]));
      const baseline = evaluateRegressionPredictions(actual, predictArm(trainX, trainRows.map(row => parseNumeric(row[targetIdx])), null, 'baseline'));
      const synthetic = evaluateRegressionPredictions(actual, predictArm(modelX, modelRows.map(row => parseNumeric(row[targetIdx])), null, 'generated'));
      splitResults.push({
        splitSeed,
        trainIndices,
        testIndices,
        trainRows,
        testRows,
        modelRows,
        preprocessing,
        generated,
        baseline,
        synthetic,
        classes: [],
        r2Lift: synthetic.r2 - baseline.r2,
        importance,
        rmseDelta: synthetic.rmse - baseline.rmse
      });
    }
  }

  const primary = splitResults[0];
  const benchmarkMode = algorithm === 'smote' ? 'AUGMENTED_TRTR' : 'TSTR';
  const provenance = {
    version: 2,
    modelType,
    ...(modelType === 'decision_tree' ? { treeSettings, firstSplitImportance:primary.importance } : {}),
    datasetHash,
    trainIndices: primary.trainIndices,
    testIndices: primary.testIndices,
    seed,
    seeds: splitResults.map(s => s.splitSeed),
    runs,
    algorithm,
    params,
    rowCount,
    targetCol,
    taskType,
    schema: primary.preprocessing.schema
  };

  if (taskType === 'classification') {
    const baseF1Stats = meanAndStd(splitResults.map(s => s.baseline.f1));
    const synF1Stats = meanAndStd(splitResults.map(s => s.synthetic.f1));
    const baseAccStats = meanAndStd(splitResults.map(s => s.baseline.accuracy));
    const synAccStats = meanAndStd(splitResults.map(s => s.synthetic.accuracy));
    const liftStats = meanAndStd(splitResults.map(s => s.macroF1Lift));
    const retVals = splitResults.map(s => s.tstrRetention).filter(v => v !== null);
    const retStats = meanAndStd(retVals);
    return {
      targetColumn: targetCol,
      taskType,
      modelType,
      baselineAccuracy: baseAccStats.mean,
      baselineF1: baseF1Stats.mean,
      syntheticAccuracy: synAccStats.mean,
      syntheticF1: synF1Stats.mean,
      macroF1Lift: liftStats.mean,
      deltaF1: liftStats.mean,
      tstrRetention: retStats.mean,
      baseline: primary.baseline,
      synthetic: primary.synthetic,
      classes: primary.classes,
      confusionMatrix: primary.synthetic.confusionMatrix,
      summaryStats: {
        metric: 'macroF1',
        runsExecuted: runs,
        seeds: provenance.seeds,
        baselineMean: baseF1Stats.mean,
        baselineStd: baseF1Stats.std,
        syntheticMean: synF1Stats.mean,
        syntheticStd: synF1Stats.std,
        liftMean: liftStats.mean,
        liftStd: liftStats.std,
        accuracyRetentionMean: retStats.mean,
        accuracyRetentionStd: retStats.std,
        perRun: splitResults.map(s => ({
          seed: s.splitSeed,
          baselineAccuracy: s.baseline.accuracy,
          baselineF1: s.baseline.f1,
          syntheticAccuracy: s.synthetic.accuracy,
          syntheticF1: s.synthetic.f1,
          macroF1Lift: s.macroF1Lift
        }))
      },
      verdict: 'EXPLORATORY',
      benchmarkMode,
      runs,
      testSize,
      actualTestFraction: primary.testRows.length / realData.length,
      testSampleCount: primary.testRows.length,
      realTrainSampleCount: primary.trainRows.length,
      trainSampleCount: primary.modelRows.length,
      provenance,
      generated: primary.generated,
      trainRows: primary.trainRows
    };
  }

  const baseR2Stats = meanAndStd(splitResults.map(s => s.baseline.r2));
  const synR2Stats = meanAndStd(splitResults.map(s => s.synthetic.r2));
  const baseRmseStats = meanAndStd(splitResults.map(s => s.baseline.rmse));
  const synRmseStats = meanAndStd(splitResults.map(s => s.synthetic.rmse));
  const baseMaeStats = meanAndStd(splitResults.map(s => s.baseline.mae));
  const synMaeStats = meanAndStd(splitResults.map(s => s.synthetic.mae));
  const r2LiftStats = meanAndStd(splitResults.map(s => s.r2Lift));
  const rmseDeltaStats = meanAndStd(splitResults.map(s => s.rmseDelta));
  return {
    targetColumn: targetCol,
    taskType,
    modelType,
    baselineR2: baseR2Stats.mean,
    baselineRmse: baseRmseStats.mean,
    baselineMae: baseMaeStats.mean,
    syntheticR2: synR2Stats.mean,
    syntheticRmse: synRmseStats.mean,
    syntheticMae: synMaeStats.mean,
    r2Lift: r2LiftStats.mean,
    rmseDelta: rmseDeltaStats.mean,
    baseline: primary.baseline,
    synthetic: primary.synthetic,
    classes: [],
    confusionMatrix: [],
    summaryStats: {
      metric: 'r2',
      runsExecuted: runs,
      seeds: provenance.seeds,
      baselineMean: baseR2Stats.mean,
      baselineStd: baseR2Stats.std,
      syntheticMean: synR2Stats.mean,
      syntheticStd: synR2Stats.std,
      liftMean: r2LiftStats.mean,
      liftStd: r2LiftStats.std,
      rmseBaselineMean: baseRmseStats.mean,
      rmseSyntheticMean: synRmseStats.mean,
      perRun: splitResults.map(s => ({
        seed: s.splitSeed,
        baselineR2: s.baseline.r2,
        baselineRmse: s.baseline.rmse,
        syntheticR2: s.synthetic.r2,
        syntheticRmse: s.synthetic.rmse,
        r2Lift: s.r2Lift
      }))
    },
    verdict: 'EXPLORATORY',
    benchmarkMode,
    runs,
    testSize,
    actualTestFraction: primary.testRows.length / realData.length,
    testSampleCount: primary.testRows.length,
    realTrainSampleCount: primary.trainRows.length,
    trainSampleCount: primary.modelRows.length,
    provenance,
    generated: primary.generated,
    trainRows: primary.trainRows
  };
}
