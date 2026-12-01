import React, { useState, useEffect, useCallback } from 'react';
import './datasets.css';
import UploadDropzone from './UploadDropzone';
import DatasetSearchBar from './DatasetSearchBar';
import DatasetCatalogList from './DatasetCatalogList';
import ColumnProfilerTable from './ColumnProfilerTable';
import PreviewRowsTable from './PreviewRowsTable';
import {
  listDatasets,
  getDatasetById,
  uploadDataset,
  deleteDataset,
} from './datasetService';
import {
  FALLBACK_BENCHMARK_DATASET,
  MOCK_DATASETS,
} from './mockDatasets';
import { Database, Sparkles, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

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

  // Load datasets from backend or fallback benchmarks
  const loadDatasets = useCallback(async (query = '') => {
    setIsLoading(true);
    try {
      const res = await listDatasets(1, 50, query);
      const items = res?.data || [];

      if (items.length > 0) {
        setDatasets(items);
        setIsFallbackMode(false);
        // If nothing is selected, select the first dataset
        setSelectedDataset((prev) => {
          if (!prev) return items[0];
          const exists = items.find((d) => d._id === prev._id);
          return exists || items[0];
        });
      } else if (!query) {
        // Backend connected but has 0 datasets: provide fallback benchmark baseline
        setDatasets(MOCK_DATASETS);
        setIsFallbackMode(true);
        setSelectedDataset(FALLBACK_BENCHMARK_DATASET);
      } else {
        setDatasets([]);
      }
    } catch (err) {
      console.warn('Dataset API unavailable or unauthenticated, falling back to benchmark data:', err.message);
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

  return (
    <div className="datasets-page">
      {/* Header Banner */}
      <div className="datasets-header">
        <span className="datasets-eyebrow">[ MODULE 02 — DATASET INGESTION &amp; PROFILER ]</span>
        <div className="datasets-title-row">
          <div>
            <h1 className="datasets-title">Datasets &amp; Schema Profiler</h1>
            <p className="datasets-subtitle">
              Ingest raw CSV / JSON data streams, execute automated schema profiling, evaluate data distributions,
              and preview tabular matrices before synthesis.
            </p>
          </div>

          {isFallbackMode && (
            <div className="telemetry-pill">
              <span className="telemetry-dot offline" />
              <span>Offline Benchmark Demo Mode</span>
            </div>
          )}
        </div>
      </div>

      {/* 1. Upload Dropzone */}
      <UploadDropzone
        onUpload={handleUpload}
        isUploading={isUploading}
        uploadError={uploadError}
        uploadSuccess={uploadSuccess}
      />

      {/* 2. Dataset Search & Catalog Controls */}
      <DatasetSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onRefresh={() => loadDatasets(searchTerm)}
        isLoading={isLoading}
        totalCount={datasets.length}
      />

      {/* 3. Dataset Catalog Cards Grid */}
      <div>
        <div className="dataset-catalog-header" style={{ marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Available Datasets
          </h2>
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

      {/* 4. Column Profiler Table */}
      {selectedDataset && (
        <ColumnProfilerTable
          columns={selectedDataset.columns || []}
          datasetName={selectedDataset.name}
          rowCount={selectedDataset.rowCount}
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
