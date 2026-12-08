function summarize(dataset) {
  return { id: dataset._id, name: dataset.name, rows: dataset.rowCount, target: dataset.targetColumn ?? null };
}

export function inspectDataset(dataset, baseline = null) {
  const profiles = new Map((dataset.columns ?? []).map(c => [c.name, c]));
  const previous = new Map((baseline?.columns ?? []).map(c => [c.name, c]));
  const currentNames = new Set(dataset.headers);
  const oldNames = new Set(baseline?.headers);
  const columns = Array.from(new Set([...currentNames, ...oldNames])).map(name => {
    const c = profiles.get(name), old = previous.get(name);
    const issues = [];
    if (currentNames.has(name)) {
      if (!c) issues.push('Profile unavailable');
      if (c?.nullCount > 0) issues.push(c.nullCount === dataset.rowCount ? 'Entire column missing' : 'Missing values');
      if (c?.uniqueCount === 1) issues.push('Single observed value');
      if (name === dataset.targetColumn && c?.nullCount > 0) issues.push('Missing prediction target');
    }
    let change = null;
    if (baseline) {
      if (!currentNames.has(name)) change = 'Removed';
      else if (!oldNames.has(name)) change = 'Added';
      else if (!old || !c) change = 'Profile unavailable';
      else change = old.dataType === c.dataType ? 'Same type' : 'Type changed';
    }
    const difference = (a,b) => Number.isFinite(a) && Number.isFinite(b) ? Number((a-b).toPrecision(12)) : null;
    return { name, issues, change, type: c?.dataType ?? null, previousType: old?.dataType ?? null,
      missing: c?.nullCount ?? null, unique: c?.uniqueCount ?? null,
      missingDeltaPoints: difference(c?.missingPct,old?.missingPct),
      meanDelta: c?.dataType === 'numeric' && old?.dataType === 'numeric' ? difference(c.mean,old.mean) : null };
  });
  return { dataset:summarize(dataset), baseline:baseline ? summarize(baseline) : null, columns };
}
