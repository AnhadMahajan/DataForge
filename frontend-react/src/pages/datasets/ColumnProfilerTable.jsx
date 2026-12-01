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

        <div className="dataset-stat-pill cyan">
          <BarChart3 size={13} />
          <span>{columns.length} Profiles Generated</span>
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
              <th>Mean ± Std</th>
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
                    <span className="mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {col.name}
                    </span>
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
                    <span className="mono">
                      {col.dataType === 'numeric' && col.mean !== null
                        ? `${formatStat(col.mean)} ± ${formatStat(col.std)}`
                        : '—'}
                    </span>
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
