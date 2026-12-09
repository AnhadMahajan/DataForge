import React from 'react';
import { Sliders, HelpCircle, BarChart3, AlertCircle } from 'lucide-react';

function formatStat(num, digits = 2) {
  if (num === null || num === undefined || Number.isNaN(num)) return '—';
  if (Math.abs(num) >= 10000 || (Math.abs(num) < 0.01 && num !== 0)) {
    return num.toExponential(2);
  }
  return Number(num).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

/**
 * Resolves or approximates IQR bounds for numeric column profiles.
 */
function resolveIqrBounds(col) {
  if (col.dataType !== 'numeric') return null;

  if (col.iqr && typeof col.iqr === 'object') {
    const { lowerBound, upperBound, q1, q3 } = col.iqr;
    if (lowerBound !== undefined && upperBound !== undefined) {
      return { lower: lowerBound, upper: upperBound };
    }
    if (q1 !== undefined && q3 !== undefined) {
      const iqr = q3 - q1;
      return {
        lower: Math.max(col.min ?? -Infinity, q1 - 1.5 * iqr),
        upper: Math.min(col.max ?? Infinity, q3 + 1.5 * iqr),
      };
    }
  }

  // Estimate from mean & std (normal approximation) if raw quantiles were omitted
  if (col.mean !== null && col.std !== null && col.std > 0) {
    const q1 = col.mean - 0.6745 * col.std;
    const q3 = col.mean + 0.6745 * col.std;
    const iqr = q3 - q1;
    const lower = col.min !== null ? Math.max(col.min, q1 - 1.5 * iqr) : q1 - 1.5 * iqr;
    const upper = col.max !== null ? Math.min(col.max, q3 + 1.5 * iqr) : q3 + 1.5 * iqr;
    return { lower, upper };
  }

  return null;
}

export default function ColumnProfilerTable({
  columns = [],
  datasetName = '',
  rowCount = null,
  headers = [],
  targetColumn = '',
  onTargetChange = null,
  isUpdatingTarget = false,
}) {
  if (!columns || columns.length === 0) {
    return (
      <div className="profiler-section">
        <div className="dataset-state-card" style={{ padding: '2rem' }}>
          <AlertCircle size={28} style={{ color: 'var(--text-muted)' }} />
          <div className="dataset-state-title">No Schema Profiles Available</div>
          <div className="dataset-state-desc">
            Select a dataset from the catalog to inspect automated type inference and statistical bounds.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profiler-section">
      <div className="profiler-header">
        <div className="profiler-title">
          <Sliders size={18} style={{ color: 'var(--accent-cyan)' }} />
          <span>Column Schema &amp; Statistical Profiler</span>
          {datasetName && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 400 }}>
              — {datasetName}
            </span>
          )}
        </div>

        <div className="profiler-header-controls">
          {onTargetChange && headers.length > 0 && (
            <label className="profiler-target-control">
              <span className="profiler-target-label">Target:</span>
              <select
                className="profiler-target-select"
                value={targetColumn || ''}
                onChange={(e) => onTargetChange(e.target.value || null)}
                disabled={isUpdatingTarget}
                aria-label="Target column"
              >
                <option value="">None</option>
                {headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="dataset-stat-pill cyan">
            <BarChart3 size={13} />
            <span>{columns.length} Profiles Generated</span>
          </div>
        </div>
      </div>

      <div className="table-responsive-wrapper">
        <table className="hud-table">
          <thead>
            <tr>
              <th>Feature Name</th>
              <th>Inferred Type</th>
              <th>Missing / Nulls</th>
              <th>Unique Values</th>
              <th>Min</th>
              <th>Max</th>
              <th>Distribution / Balance</th>
              <th>IQR Bounds [Q1, Q3]</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((col) => {
              const type = col.dataType || 'categorical';
              const missingPct = typeof col.missingPct === 'number' ? col.missingPct : 0;
              const nullCount = col.nullCount ?? 0;
              const iqrBounds = resolveIqrBounds(col);

              return (
                <tr key={col.name}>
                  <td>
                    <div className="profiler-name-cell">
                      <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {col.name}
                      </span>
                      {targetColumn === col.name && (
                        <span className="dataset-card-target-badge">TARGET</span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className={`type-badge ${type}`}>
                      {type}
                    </span>
                  </td>

                  <td>
                    <div className="missing-indicator">
                      <span>{nullCount} ({missingPct.toFixed(1)}%)</span>
                      {missingPct > 0 && (
                        <div className="missing-bar-track" title={`${missingPct.toFixed(1)}% missing`}>
                          <div
                            className="missing-bar-fill"
                            style={{ width: `${Math.min(100, missingPct)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className="mono">
                      {col.uniqueCount !== undefined && col.uniqueCount !== null
                        ? col.uniqueCount.toLocaleString()
                        : '—'}
                    </span>
                  </td>

                  <td>
                    <span className="mono">
                      {formatStat(col.min)}
                    </span>
                  </td>

                  <td>
                    <span className="mono">
                      {formatStat(col.max)}
                    </span>
                  </td>

                  <td>
                    {col.dataType === 'numeric' && col.mean !== null ? (
                      <span className="mono">
                        {`${formatStat(col.mean)} ± ${formatStat(col.std)}`}
                      </span>
                    ) : Array.isArray(col.classBalance) && col.classBalance.length > 0 ? (
                      <div
                        className="class-balance-list"
                        title={col.classBalance.map((item) => `${item.value}: ${item.count} (${item.pct}%)`).join(', ')}
                      >
                        {col.classBalance.slice(0, 3).map((item) => (
                          <div key={String(item.value)} className="class-balance-row">
                            <span className="class-balance-name">{String(item.value)}</span>
                            <div className="class-balance-track">
                              <div
                                className="class-balance-fill"
                                style={{ width: `${Math.min(100, Number(item.pct) || 0)}%` }}
                              />
                            </div>
                            <span className="class-balance-pct">{Number(item.pct).toFixed(0)}%</span>
                          </div>
                        ))}
                        {col.classBalance.length > 3 && (
                          <span className="class-balance-more">
                            +{col.classBalance.length - 3} more
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="mono" style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>

                  <td>
                    {iqrBounds ? (
                      <span className="iqr-badge">
                        [{formatStat(iqrBounds.lower)}, {formatStat(iqrBounds.upper)}]
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
