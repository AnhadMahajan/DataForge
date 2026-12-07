import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import './datasets.css';
import UploadDropzone from './UploadDropzone';
import DatasetSearchBar from './DatasetSearchBar';
import DatasetCatalogList from './DatasetCatalogList';
import ColumnProfilerTable from './ColumnProfilerTable';
import PreviewRowsTable from './PreviewRowsTable';
import { getAuthToken } from '../../api/client';
import {
  listDatasets,
  getDatasetById,
  uploadDataset,
  importSampleDataset,
  updateDatasetTarget,
  deleteDataset,
} from './datasetService';
import {
  FALLBACK_BENCHMARK_DATASET,
  MOCK_DATASETS,
} from './mockDatasets';
import { Database, Sparkles, AlertCircle, Info, CheckCircle2, Loader2 } from 'lucide-react';

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isFallbackMode, setIsFallbackMode] = useState(false);
  const [isImportingSample, setIsImportingSample] = useState(false);
  const [isUpdatingTarget, setIsUpdatingTarget] = useState(false);
  const isAuthenticated = Boolean(getAuthToken());

  // Load datasets from backend or fallback benchmarks
  const loadDatasets = useCallback(async (query = '') => {
    setIsLoading(true);
    if (!getAuthToken()) {
      setIsFallbackMode(true);
      const filtered = query
        ? MOCK_DATASETS.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()))
        : MOCK_DATASETS;
      setDatasets(filtered);
      setSelectedDataset((prev) => prev || FALLBACK_BENCHMARK_DATASET);
      setIsLoading(false);
      return;
    }

    try {
      const res = await listDatasets(1, 50, query);
      const items = res?.data || [];

      setDatasets(items);
      setIsFallbackMode(false);
      if (items.length > 0) {
        setSelectedDataset((prev) => {
          if (!prev) return items[0];
          const exists = items.find((d) => d._id === prev._id);
          return exists || items[0];
        });
      } else {
        setSelectedDataset(null);
      }
    } catch (err) {
      console.warn('Dataset API unavailable or session expired:', err.message);
      setIsFallbackMode(true);
      const filtered = query
        ? MOCK_DATASETS.filter((d) => d.name.toLowerCase().includes(query.toLowerCase()))
        : MOCK_DATASETS;
      setDatasets(filtered);
      setSelectedDataset((prev) => prev || FALLBACK_BENCHMARK_DATASET);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasets(searchTerm);
  }, [loadDatasets, searchTerm]);

  // Handle dataset inspection
  const handleSelectDataset = useCallback(async (dataset) => {
    if (!dataset) return;

    // If it's a fallback or already has full preview & columns
    if (dataset._id?.startsWith('benchmark-') || (dataset.columns?.length && dataset.preview?.length)) {
      setSelectedDataset(dataset);
      return;
    }

    try {
      const res = await getDatasetById(dataset._id, 20, 0);
      if (res?.data) {
        setSelectedDataset(res.data);
      } else {
        setSelectedDataset(dataset);
      }
    } catch (err) {
      console.warn('Failed to fetch full dataset preview slice, using metadata:', err.message);
      setSelectedDataset(dataset);
    }
  }, []);

  // Handle file ingestion
  const handleUpload = async ({ file, name, targetColumn }) => {
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await uploadDataset({ file, name, targetColumn });
      const created = res?.data;

      setUploadSuccess(`"${created?.name || file.name}" was successfully ingested and profiled!`);
      // Reload catalog and auto-inspect newly uploaded dataset
      await loadDatasets();
      if (created) {
        setSelectedDataset(created);
      }
    } catch (err) {
      console.error('Ingestion failed:', err);
      setUploadError(err.message || 'Dataset ingestion failed. Please verify file format.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleImportSample = async () => {
    setIsImportingSample(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await importSampleDataset();
      const created = res?.data;
      setUploadSuccess(`Imported "${created?.name || 'Customer Churn Benchmark'}" into your workspace.`);
      await loadDatasets();
      if (created) {
        setSelectedDataset(created);
      }
    } catch (err) {
      setUploadError(err.message || 'Failed to import sample dataset. Please sign in first.');
    } finally {
      setIsImportingSample(false);
    }
  };

  // Handle dataset deletion
  const handleDeleteDataset = async (id) => {
    if (!id) return;
    setDeletingId(id);

    try {
      if (id.startsWith('benchmark-')) {
        // Local removal for mock datasets
        setDatasets((prev) => prev.filter((d) => d._id !== id));
        if (selectedDataset?._id === id) {
          const remaining = datasets.filter((d) => d._id !== id);
          setSelectedDataset(remaining[0] || null);
        }
      } else {
        await deleteDataset(id);
        setDatasets((prev) => prev.filter((d) => d._id !== id));
        if (selectedDataset?._id === id) {
          const remaining = datasets.filter((d) => d._id !== id);
          setSelectedDataset(remaining[0] || null);
        }
      }
    } catch (err) {
      console.error('Failed to delete dataset:', err);
      alert(`Deletion error: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleTargetChange = async (nextTarget) => {
    if (!selectedDataset?._id || String(selectedDataset._id).startsWith('benchmark-')) return;
    setIsUpdatingTarget(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await updateDatasetTarget(selectedDataset._id, nextTarget);
      const updatedTarget = res?.data?.targetColumn ?? nextTarget;
      setSelectedDataset((prev) => (prev ? { ...prev, targetColumn: updatedTarget } : prev));
      setDatasets((prev) =>
        prev.map((ds) => (ds._id === selectedDataset._id ? { ...ds, targetColumn: updatedTarget } : ds))
      );
      setUploadSuccess(
        updatedTarget
          ? `Target column updated to "${updatedTarget}".`
          : 'Cleared default target column.'
      );
    } catch (err) {
      setUploadError(err.message || 'Failed to update target column.');
    } finally {
      setIsUpdatingTarget(false);
    }
  };

  return (
    <div className="datasets-page">
      {/* Header Banner */}
      <div className="datasets-header">
        <span className="datasets-eyebrow">Datasets</span>
        <div className="datasets-title-row">
          <div>
            <h1 className="datasets-title">Dataset library</h1>
            <p className="datasets-subtitle">
              Ingest raw CSV or JSON data, run automated schema profiling, inspect distributions,
              and preview tabular matrices before synthesis.
            </p>
          </div>

          {isFallbackMode && (
            <div className="telemetry-pill">
              <span className="telemetry-dot offline" />
              <span>{isAuthenticated ? 'Offline Fallback Preview' : 'Sign in to manage personal datasets'}</span>
            </div>
          )}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="dataset-auth-banner">
          <Info size={16} />
          <span>
            Showing offline sample metadata. <Link to="/auth">Sign in or create an account</Link> to upload files, import sample datasets, and run benchmarks.
          </span>
        </div>
      )}

      <div className="library-intake"><section className="intake-upload"><h2>Import a table</h2>
      <UploadDropzone
        onUpload={handleUpload}
        isUploading={isUploading}
        uploadError={uploadError}
        uploadSuccess={uploadSuccess}
      />

      </section><section className="intake-catalog">
      <DatasetSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onRefresh={() => loadDatasets(searchTerm)}
        isLoading={isLoading}
        totalCount={datasets.length}
      />

      {/* 3. Dataset Catalog Cards Grid */}
      <div>
        <div className="dataset-catalog-header" style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Available Datasets
          </h2>
          {isAuthenticated && (
            <button
              type="button"
              className="btn-refresh"
              onClick={handleImportSample}
              disabled={isImportingSample}
            >
              {isImportingSample ? <Loader2 size={14} className="spinner" style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={14} />}
              <span>{isImportingSample ? 'Importing...' : 'Import Sample Churn Dataset'}</span>
            </button>
          )}
        </div>

        <DatasetCatalogList
          datasets={datasets}
          selectedDatasetId={selectedDataset?._id}
          onSelectDataset={handleSelectDataset}
          onDeleteDataset={handleDeleteDataset}
          isLoading={isLoading}
          deletingId={deletingId}
        />
      </div>

      </section></div>
      {selectedDataset && (
        <ColumnProfilerTable
          columns={selectedDataset.columns || []}
          datasetName={selectedDataset.name}
          rowCount={selectedDataset.rowCount}
          headers={selectedDataset.headers || selectedDataset.columns?.map((c) => c.name) || []}
          targetColumn={selectedDataset.targetColumn || ''}
          onTargetChange={isAuthenticated && !String(selectedDataset._id || '').startsWith('benchmark-') ? handleTargetChange : null}
          isUpdatingTarget={isUpdatingTarget}
        />
      )}

      {/* 5. 20-Row Matrix Preview Table */}
      {selectedDataset && (
        <PreviewRowsTable
          headers={selectedDataset.headers || selectedDataset.columns?.map((c) => c.name) || []}
          preview={selectedDataset.preview || []}
          rowCount={selectedDataset.rowCount}
          previewMeta={selectedDataset.previewMeta}
          datasetName={selectedDataset.name}
        />
      )}
    </div>
  );
}
