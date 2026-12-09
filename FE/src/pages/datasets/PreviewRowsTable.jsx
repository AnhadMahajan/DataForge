import React from 'react';
import { Table, Eye, Layers, AlertCircle } from 'lucide-react';

function formatCellValue(val) {
  if (val === null || val === undefined) {
    return <span className="preview-cell-null">&lt;null&gt;</span>;
  }
  if (typeof val === 'boolean') {
    return <span className="mono" style={{ color: val ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>{String(val)}</span>;
  }
  if (typeof val === 'number') {
    return <span className="mono">{Number.isInteger(val) ? val.toLocaleString() : val.toFixed(2)}</span>;
  }
  const str = String(val);
  return <span title={str}>{str}</span>;
}

export default function PreviewRowsTable({
  headers = [],
  preview = [],
  rowCount = null,
  previewMeta = null,
  datasetName = '',
}) {
  if (!preview || preview.length === 0 || !headers || headers.length === 0) {
    return (
      <div className="preview-section">
        <div className="dataset-state-card" style={{ padding: '2rem' }}>
          <AlertCircle size={28} style={{ color: 'var(--text-muted)' }} />
          <div className="dataset-state-title">No Sample Rows Available</div>
          <div className="dataset-state-desc">
            Raw preview rows are loaded when inspecting a dataset. Select a dataset above to view its first 20 records.
          </div>
        </div>
      </div>
    );
  }

  const returnedRows = previewMeta?.returnedRows ?? preview.length;
  const totalRows = previewMeta?.totalRows ?? rowCount ?? returnedRows;
  const offset = previewMeta?.offset ?? 0;

  return (
    <div className="preview-section">
      <div className="preview-header">
        <div className="profiler-title">
          <Table size={18} style={{ color: 'var(--accent-emerald)' }} />
          <span>Tabular Matrix Preview</span>
          {datasetName && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 400 }}>
              — {datasetName}
            </span>
          )}
        </div>

        <div className="preview-badge-slice">
          <Eye size={12} style={{ display: 'inline', marginRight: '5px', verticalAlign: 'middle' }} />
          <span>
            Displaying rows {offset + 1}–{offset + returnedRows} of {totalRows.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="table-responsive-wrapper">
        <table className="hud-table preview-table">
          <thead>
            <tr>
              <th className="preview-row-idx">#</th>
              {headers.map((header, idx) => (
                <th key={`${header}-${idx}`}>
                  <span className="mono">{header}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, rowIdx) => {
              const rowNum = offset + rowIdx + 1;
              const cells = Array.isArray(row)
                ? row
                : headers.map((h) => (row && typeof row === 'object' ? row[h] : null));

              return (
                <tr key={rowIdx}>
                  <td className="preview-row-idx">{rowNum < 10 ? `0${rowNum}` : rowNum}</td>
                  {cells.map((cell, colIdx) => (
                    <td key={colIdx}>
                      {formatCellValue(cell)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
