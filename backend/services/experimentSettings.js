import { inputError } from './inputValidation.js';

export function settingsFromReport(report) {
  const p = report.provenance;
  const testSize = report.tstrBenchmark?.testSize;
  if (p?.version !== 2 || !report.datasetId || !p.algorithm || !p.targetCol || !Number.isFinite(testSize))
    throw inputError('This report lacks the saved dataset or settings required to repeat it', 422);
  return { algorithm:p.algorithm, params:p.params ?? {}, targetCol:p.targetCol, taskType:p.taskType,
    modelType:report.modelType ?? 'knn', testSize, seed:p.seed, runs:p.runs, rowCount:p.rowCount };
}

export function schemaIssues(expected, actual) {
  const byName = new Map(actual.map(c => [c.name,c.dataType]));
  const names = new Set(expected.map(c => c.name));
  const issues = [];
  for (const column of expected) {
    if (!byName.has(column.name)) issues.push('Missing column: ' + column.name);
    else if (column.dataType !== byName.get(column.name)) issues.push(column.name + ': expected ' + column.dataType + ', found ' + byName.get(column.name));
  }
  for (const column of actual) if (!names.has(column.name)) issues.push('Additional column: ' + column.name);
  if (!issues.length && expected.some((c,i) => c.name !== actual[i].name)) issues.push('Column order differs from the saved recipe');
  return issues;
}

export function checkMatch(reference, result) {
  const a = reference.tstrBenchmark.summaryStats, b = result.summaryStats;
  const score = result.taskType === 'classification' ? 'baselineF1' : 'baselineR2';
  if (reference.provenance.datasetHash !== result.provenance.datasetHash ||
      JSON.stringify(reference.provenance.testIndices) !== JSON.stringify(result.provenance.testIndices) ||
      !Array.isArray(a?.perRun) || a.perRun.length !== b.perRun.length ||
      !a.perRun.every((r,i) => r.seed === b.perRun[i].seed && r[score] === b.perRun[i][score]))
    throw inputError('The dataset, split or baseline has changed. Start a new reference benchmark.', 409);
}
