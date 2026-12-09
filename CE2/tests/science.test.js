import test from 'node:test';
import assert from 'node:assert/strict';
import { fitDecisionTree } from '../services/decisionTree.js';
import { executeSynthesis, normalInverseCdf, normalScores } from '../services/synthesisEngine.js';
import { auditDatasetFidelity, computeTwoSampleKS, computeWasserstein1D } from '../services/fidelityEngine.js';
import { executeTstrBenchmark, stratifiedSplit, fitPreprocessor, evaluatePredictions, evaluateRegressionPredictions } from '../services/tstrEngine.js';
const headers = ['value', 'color', 'label'];
test('regression error percentiles interpolate sorted absolute errors on the holdout', () => {
  const metrics=evaluateRegressionPredictions([0,0,0,0],[10,-1,0,-3]);
  assert.equal(metrics.medianAbsoluteError,2);
  assert.ok(Math.abs(metrics.p90AbsoluteError-7.9)<1e-10);
});
test('tree classification groups encoded importances by source column and excludes the outcome', async () => {
  const result = await executeTstrBenchmark({
    modelType:'decision_tree', headers:['constant','color','target'],
    realData:Array.from({length:80}, (_,i) => [1,i%2 ? 'red' : 'blue', i%2 ? 'yes' : 'no']),
    targetCol:'target', taskType:'classification', seed:21, rowCount:80
  });
  assert.equal(result.baselineAccuracy, 1);
  assert.deepEqual(result.provenance.firstSplitImportance.baseline, [{column:'color',share:1},{column:'constant',share:0}]);
  assert.equal(result.provenance.modelType,'decision_tree');
});

test('regression tree learns distinct leaf means and handles a constant target', () => {
  const x = [[0],[0],[1],[1],[2],[2]];
  const model = fitDecisionTree(x,[2,4,10,10,20,20],false);
  assert.deepEqual(model.predict([[0],[1],[2]]),[3,10,20]);
  const constant = fitDecisionTree(x,Array(6).fill(5),false);
  assert.deepEqual(constant.gainByFeature,[0]);
  assert.deepEqual(constant.predict([[42]]),[5]);
});
const realData = Array.from({
  length: 80
}, (_, i) => [i % 2 ? 100 + i : i, i % 2 ? 'red' : 'blue', i % 2]);
const options = {
  headers,
  realData,
  targetCol: 'label',
  taskType: 'classification',
  rowCount: 80,
  seed: 42
};
test('inverse normal reference points, symmetry and monotonicity', () => {
  for (const [p, expected] of [[.001, -3.090232306], [.01, -2.326347874], [.05, -1.644853627], [.5, 0], [.95, 1.644853627], [.99, 2.326347874]]) {
    assert.ok(Math.abs(normalInverseCdf(p) - expected) < 1e-7);
  }
  const values = Array.from({
    length: 999
  }, (_, i) => normalInverseCdf((i + 1) / 1000));
  assert.ok(values.every((v, i) => i === 0 || v > values[i - 1]));
  assert.deepEqual(normalScores([1, 1, 1]), [0, 0, 0]);
});
test('KS handles all ties and unequal sample lengths; no invented p-values', () => {
  assert.equal(computeTwoSampleKS([0, 0, 1, 1], [0, 1]).dStat, 0);
  assert.equal(computeTwoSampleKS([0, 0], [1, 1]).dStat, 1);
  assert.equal(computeTwoSampleKS([0], [0]).pVal, null);
  assert.equal(computeTwoSampleKS([], [1]).dStat, null);
});
test('Wasserstein integrates empirical CDFs exactly', () => {
  assert.equal(computeWasserstein1D([0, 0, 1, 1], [0, 1]), 0);
  assert.equal(computeWasserstein1D([0], [2, 4]), 3);
  assert.equal(computeWasserstein1D([], [1]), null);
});
test('categorical copies are duplicates, never a privacy guarantee', async () => {
  const audit = await auditDatasetFidelity({
    headers: ['x'],
    realData: [['a'], ['b']],
    syntheticData: [['a'], ['b']]
  });
  assert.equal(audit.exactDuplicateCount, 2);
  assert.equal(audit.nonDuplicateRate, 0);
  assert.equal(audit.dcrPrivacyScore, 0);
  assert.equal(audit.privacyGuarantee, false);
  assert.equal(audit.ksPValueMean, null);
  assert.equal(audit.columnMetrics[0].totalVariation, 0);
});
test('numeric nulls are excluded, schema inference is not first-row dependent', async () => {
  const audit = await auditDatasetFidelity({
    headers: ['x'],
    realData: [[null], [10], [20]],
    syntheticData: [[10], [20]]
  });
  assert.equal(audit.columnMetrics[0].wasserstein, 0);
  assert.equal(audit.columnMetrics[0].ksStat, 0);
  assert.equal(audit.columnMetrics[0].missingReal, 1 / 3);
});
for (const algorithm of ['copula', 'kde', 'smote', 'gaussian_jitter']) {
  test(`${algorithm} preserves target labels and is reproducible`, async () => {
    const input = {
      headers,
      data: realData,
      targetCol: 'label',
      taskType: 'classification',
      algorithm,
      rowCount: 30,
      seed: 42
    };
    const a = await executeSynthesis(input),
      b = await executeSynthesis(input);
    assert.deepEqual(a, b);
    assert.equal(a.syntheticData.length, 30);
    assert.ok(a.syntheticData.every(row => [0, 1].includes(row[2])));
    assert.ok(a.syntheticData.every(row => row[1] === (row[2] ? 'red' : 'blue')));
  });
}
test('copula preserves a strong negative correlation and constant columns', async () => {
  const data = Array.from({
    length: 100
  }, (_, i) => [i, 99 - i, 7]);
  const out = await executeSynthesis({
    headers: ['x', 'y', 'constant'],
    data,
    rowCount: 500
  });
  assert.ok(out.syntheticData.every(r => r[2] === 7));
  assert.ok(out.syntheticData.filter(r => Math.abs(r[0] + r[1] - 99) <= 2).length > 480);
});
test('SMOTE samples minority rows, excludes self, rejects singleton classes', async () => {
  const data = [[0, 'small'], [2, 'small'], ...Array.from({
    length: 8
  }, (_, i) => [100 + i, 'large'])];
  const out = await executeSynthesis({
    headers: ['x', 'y'],
    data,
    algorithm: 'smote',
    targetCol: 'y',
    taskType: 'classification',
    rowCount: 20
  });
  assert.ok(out.syntheticData.every(r => r[1] === 'small' && r[0] > 0 && r[0] < 2));
  await assert.rejects(executeSynthesis({
    headers: ['x', 'y'],
    data: [[0, 'small'], [10, 'large'], [11, 'large']],
    algorithm: 'smote',
    targetCol: 'y',
    taskType: 'classification'
  }), /two rows/);
});
test('unsupported algorithms and malformed/over-budget requests fail before generation', async () => {
  for (const algorithm of ['adasyn', 'invalid']) await assert.rejects(executeSynthesis({
    headers,
    data: realData,
    algorithm
  }), /Unsupported/);
  for (const rowCount of [0, -1, 1.5, Infinity, 100000000, '100']) await assert.rejects(executeSynthesis({
    headers,
    data: realData,
    rowCount
  }));
  await assert.rejects(executeSynthesis({
    headers,
    data: [[1]]
  }), /rectangular/);
  await assert.rejects(executeSynthesis({
    headers: ['x', 'x'],
    data: [[1, 2]]
  }), /unique/);
  await assert.rejects(executeSynthesis({
    headers: ['x'],
    data: [[Infinity]]
  }), /finite/);
  await assert.rejects(executeSynthesis({
    headers,
    data: realData,
    algorithm: 'smote'
  }), /explicit/);
});
test('stratified split has disjoint, exhaustive, reproducible class coverage', () => {
  const split = stratifiedSplit(headers, realData, 'label', .25, 42);
  assert.deepEqual(split, stratifiedSplit(headers, realData, 'label', .25, 42));
  assert.equal(new Set([...split.trainIndices, ...split.testIndices]).size, realData.length);
  assert.ok(split.trainIndices.every(i => !split.testIndices.includes(i)));
  for (const indices of Object.values(split)) assert.equal(new Set(indices.map(i => realData[i][2])).size, 2);
});
test('holdout changes do not alter generated training rows or fitted preprocessing', async () => {
  const initial = await executeTstrBenchmark(options);
  const changed = realData.map(r => [...r]);
  for (const i of initial.provenance.testIndices) changed[i][0] += 1000000;
  const rerun = await executeTstrBenchmark({
    ...options,
    realData: changed
  });
  assert.deepEqual(initial.generated, rerun.generated);
  assert.notEqual(initial.provenance.datasetHash, rerun.provenance.datasetHash);
  assert.equal(initial.verdict, 'EXPLORATORY');
});
test('categorical predictor survives preprocessing and achieves perfect held-out accuracy', async () => {
  const rows = Array.from({
    length: 80
  }, (_, i) => [i % 2 ? 'red' : 'blue', i % 2 ? 'yes' : 'no']);
  const result = await executeTstrBenchmark({
    headers: ['color', 'target'],
    realData: rows,
    targetCol: 'target',
    taskType: 'classification',
    rowCount: 80
  });
  assert.equal(result.baselineAccuracy, 1);
  assert.equal(result.syntheticAccuracy, 1);
  assert.equal(result.modelType, 'knn');
});
test('preprocessor retains missingness and has a stable unknown-category column', () => {
  const preprocessing = fitPreprocessor(['x', 'category', 'target'], [[0, 'a', 0], [2, 'b', 1]], 'target');
  const [missing, unseen] = preprocessing.transform([[null, 'a', 0], [2, 'new', 1]]);
  assert.equal(missing[1], 1);
  assert.equal(unseen.at(-1), 1);
  assert.equal(missing.length, unseen.length);
});
test('metric label order matches the returned confusion matrix', () => {
  const m = evaluatePredictions(['b', 'a'], ['a', 'a'], ['a', 'b']);
  assert.deepEqual(m.confusionMatrix, [[1, 0], [1, 0]]);
  assert.equal(m.accuracy, .5);
});
test('benchmark rejects invalid splits, existing synthetic rows and unsupported tasks/models', async () => {
  for (const testSize of [0, 1, 2, -1, NaN, '0.25']) await assert.rejects(executeTstrBenchmark({
    ...options,
    testSize
  }));
  await assert.rejects(executeTstrBenchmark({
    ...options,
    syntheticData: realData
  }), /pre-generated/);
  await assert.rejects(executeTstrBenchmark({
    ...options,
    modelType: 'random_forest'
  }), /knn/);
  await assert.rejects(executeTstrBenchmark({
    ...options,
    targetCol: 'color',
    taskType: 'regression'
  }), /numeric/);
  await assert.rejects(executeTstrBenchmark({
    ...options,
    taskType: 'clustering'
  }), /classification or regression/);
});
test('SMOTE benchmark trains on augmented real rows and reports that distinction', async () => {
  const result = await executeTstrBenchmark({
    ...options,
    algorithm: 'smote'
  });
  assert.equal(result.benchmarkMode, 'AUGMENTED_TRTR');
  assert.equal(result.trainSampleCount, result.realTrainSampleCount + 80);
});


test('output byte budget rejects amplification of long categorical cells', async () => {
  await assert.rejects(executeSynthesis({ headers: ['x'], data: [['a'.repeat(1000)]], rowCount: 10000 }), /MAX_OUTPUT_BYTES/);
});

test('regression benchmark computes R2, RMSE, and MAE while rejecting SMOTE on continuous targets', async () => {
  const regData = Array.from({ length: 80 }, (_, i) => [i, i * 2 + (i % 3) * 0.5]);
  const res = await executeTstrBenchmark({
    headers: ['x', 'y'],
    realData: regData,
    targetCol: 'y',
    taskType: 'regression',
    algorithm: 'copula',
    rowCount: 80,
    seed: 7,
  });
  assert.equal(res.taskType, 'regression');
  assert.ok(Number.isFinite(res.baselineR2) && res.baselineR2 > 0.9);
  assert.ok(Number.isFinite(res.syntheticR2) && res.syntheticR2 > 0.85);
  assert.ok(Number.isFinite(res.syntheticRmse) && Number.isFinite(res.syntheticMae));
  assert.equal(res.summaryStats.metric, 'r2');

  await assert.rejects(executeSynthesis({
    headers: ['x', 'y'],
    data: regData,
    algorithm: 'smote',
    targetCol: 'y',
    taskType: 'regression',
  }), /classification/);
});

test('multi-seed benchmark runs multiple holdout splits and reports mean ± std summaryStats', async () => {
  const res = await executeTstrBenchmark({
    ...options,
    runs: 3,
    seed: 42,
  });
  assert.equal(res.runs, 3);
  assert.equal(res.summaryStats.runsExecuted, 3);
  assert.deepEqual(res.summaryStats.seeds, [42, 43, 44]);
  assert.equal(res.summaryStats.perRun.length, 3);
  assert.ok(Number.isFinite(res.summaryStats.baselineMean) && res.summaryStats.baselineStd >= 0);
  assert.ok(Number.isFinite(res.summaryStats.syntheticMean) && res.summaryStats.syntheticStd >= 0);
});
