import React, { useState } from 'react';
import { Database, FileSpreadsheet, Eye, Trash2, Calendar, Target, Layers, Hash, AlertTriangle, Loader2 } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function formatDate(dateStr) {
  if (!dateStr) return 'Just now';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export default function DatasetCatalogList({
  datasets = [],
  selectedDatasetId = null,
  onSelectDataset,
  onDeleteDataset,
  isLoading = false,
  deletingId = null,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const handleDeleteClick = (e, datasetId) => {
    e.stopPropagation();
    if (confirmDeleteId === datasetId) {
      if (onDeleteDataset) {
        onDeleteDataset(datasetId);
      }
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(datasetId);
    }
  };

  const handleCancelDelete = (e) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
  };

  if (isLoading && datasets.length === 0) {
    return (
      <div className="dataset-state-card">
        <Loader2 size={32} className="spinner" style={{ animation: 'spin 1s linear infinite', color: 'var(--accent-cyan)' }} />
        <div className="dataset-state-title">Loading Ingested Datasets...</div>
        <div className="dataset-state-desc">Connecting to DataForge telemetry catalog</div>
      </div>
    );
  }

  if (datasets.length === 0) {
    return (
      <div className="dataset-state-card">
        <Database size={36} style={{ color: 'var(--text-muted)' }} />
        <div className="dataset-state-title">No Datasets Found</div>
        <div className="dataset-state-desc">
          Upload a new CSV or JSON dataset above to ingest, profile, and inspect its schema distributions.
        </div>
      </div>
    );
  }

  return (
    <div className="dataset-catalog-grid">
      {datasets.map((dataset) => {
        const isSelected = selectedDatasetId === dataset._id;
        const isDeleting = deletingId === dataset._id;
        const isConfirming = confirmDeleteId === dataset._id;

        // Inferred or explicit target column
        const target = dataset.targetColumn || (dataset.columns?.find((c) => c.isTarget)?.name);

        return (
          <div
            key={dataset._id || dataset.name}
            className={`dataset-card ${isSelected ? 'is-active' : ''}`}
            onClick={() => onSelectDataset && onSelectDataset(dataset)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onSelectDataset && onSelectDataset(dataset);
              }
            }}
          >
            <div>
              <div className="dataset-card-top">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 className="dataset-card-name" title={dataset.name}>
                    {dataset.name}
                  </h3>
                  <div className="dataset-card-source">
                    <FileSpreadsheet size={13} />
                    <span className="mono">{dataset.filename || 'source.csv'}</span>
                    {dataset.sizeBytes ? <span>• {formatBytes(dataset.sizeBytes)}</span> : null}
                  </div>
                </div>
              </div>

              {/* Matrix Dimensions / Shape */}
              <div className="dataset-card-stats" style={{ marginTop: '0.85rem' }}>
                <div className="dataset-stat-pill emerald">
                  <Hash size={12} />
                  <span>{(dataset.rowCount ?? 0).toLocaleString()} rows</span>
                </div>
                <div className="dataset-stat-pill cyan">
                  <Layers size={12} />
                  <span>{dataset.columnCount ?? dataset.headers?.length ?? 0} features</span>
                </div>
              </div>

              {/* Target column indicator */}
              {target && (
                <div className="dataset-card-target" style={{ marginTop: '0.75rem' }}>
                  <Target size={13} style={{ color: 'var(--accent-amber)' }} />
                  <span>Target:</span>
                  <span className="dataset-card-target-badge">{target}</span>
                </div>
              )}
            </div>

            {/* Footer with Timestamp and Action Buttons */}
            <div className="dataset-card-footer">
              <div className="dataset-card-time">
                <Calendar size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                <span>{formatDate(dataset.createdAt)}</span>
              </div>

              <div className="dataset-card-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={isSelected ? 'btn-hud-primary' : 'btn-hud-secondary'}
                  onClick={() => onSelectDataset && onSelectDataset(dataset)}
                  title="Inspect Column Profiler & Preview"
                >
                  <Eye size={13} />
                  <span>{isSelected ? 'Inspecting' : 'Inspect'}</span>
                </button>

                {isConfirming ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="btn-hud-danger"
                      onClick={(e) => handleDeleteClick(e, dataset._id)}
                      disabled={isDeleting}
                      title="Confirm dataset deletion"
                    >
                      {isDeleting ? <Loader2 size={12} className="spinner" /> : <AlertTriangle size={12} />}
                      <span>Confirm</span>
                    </button>
                    <button
                      type="button"
                      className="btn-hud-secondary"
                      style={{ padding: '0.4rem 0.55rem', fontSize: '0.75rem' }}
                      onClick={handleCancelDelete}
                      disabled={isDeleting}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-hud-danger"
                    onClick={(e) => handleDeleteClick(e, dataset._id)}
                    disabled={isDeleting}
                    title="Delete dataset"
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
