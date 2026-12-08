import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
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
  importSampleDataset,
  updateDatasetTarget,
  deleteDataset,
} from './datasetService';
import { Sparkles, Loader2 } from 'lucide-react';

export default function DatasetsPage() {
  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [total, setTotal] = useState(null);
  const [inspectionError, setInspectionError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [catalogError, setCatalogError] = useState('');
  const latestCatalogRequest = useRef(0);
  const [isImportingSample, setIsImportingSample] = useState(false);
  const [isUpdatingTarget, setIsUpdatingTarget] = useState(false);
  const loadDatasets = useCallback(async (query = '', requestedPage = 1) => {
    const request = ++latestCatalogRequest.current;
    setCatalogError('');
    setIsLoading(true);
    try {
      const res = await listDatasets(requestedPage, 25, query);
      if (request !== latestCatalogRequest.current) return;
      const items = res.data;

      const lastPage = Math.max(1, res.pages);
      setTotal(res.total);
      setPageCount(lastPage);
      if (requestedPage > lastPage) {
        setPage(lastPage);
        return;
      }
      setDatasets(items);
      if (items.length > 0) {
        setSelectedDataset((prev) => {
          if (!prev) return items[0];
          const exists = items.find((d) => d._id === prev._id);
          return exists ? { ...prev, ...exists } : items[0];
        });
      } else {
        setSelectedDataset(null);
      }
    } catch (err) {
      if (request !== latestCatalogRequest.current) return;
      setTotal(null);
      setDatasets([]);
      setSelectedDataset(null);
      setCatalogError(err.message || 'Could not load the dataset catalog.');
    } finally {
      if (request === latestCatalogRequest.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadDatasets(searchTerm, page), searchTerm ? 220 : 0);
    return () => {
      clearTimeout(timer);
      latestCatalogRequest.current++;
    };
  }, [loadDatasets, searchTerm, page]);

  const selectedId = selectedDataset?._id;
  const [previewAttempt, setPreviewAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setInspectionError('');
    if (selectedId) {
      getDatasetById(selectedId, 20, 0)
        .then(({data}) => {
          if (active) setSelectedDataset(current => current?._id === selectedId ? { ...current, preview: data.preview, previewMeta: data.previewMeta } : current);
        })
        .catch(error => { if (active) setInspectionError(error.message); });
    }
    return () => { active = false; };
  }, [selectedId, previewAttempt]);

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
      setPage(1);
      setSearchTerm('');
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
      setPage(1);
      setSearchTerm('');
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
      await deleteDataset(id);
      await loadDatasets(searchTerm, page);
    } catch (err) {
      console.error('Failed to delete dataset:', err);
      alert(`Deletion error: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleTargetChange = async (nextTarget) => {
    if (!selectedDataset?._id) return;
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

        </div>
      </div>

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
        onSearchChange={query => { setSearchTerm(query); setPage(1); }}
        onRefresh={() => loadDatasets(searchTerm, page)}
        isLoading={isLoading}
        totalCount={total}
      />

      {/* 3. Dataset Catalog Cards Grid */}
      <div>
        <div className="dataset-catalog-header" style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Available Datasets
          </h2>
          <button
              type="button"
              className="btn-refresh"
              onClick={handleImportSample}
              disabled={isImportingSample}
            >
              {isImportingSample ? <Loader2 size={14} className="spinner" style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={14} />}
              <span>{isImportingSample ? 'Importing...' : 'Import Sample Churn Dataset'}</span>
          </button>
        </div>

        {catalogError ? <div role="alert" className="dataset-state-card">
          <p>{catalogError}</p>
          <button type="button" onClick={() => loadDatasets(searchTerm, page)}>Retry catalog</button>
        </div> : <DatasetCatalogList
          datasets={datasets}
          selectedDatasetId={selectedDataset?._id}
          onSelectDataset={dataset => setSelectedDataset(current => current?._id === dataset._id ? current : dataset)}
          onDeleteDataset={handleDeleteDataset}
          isLoading={isLoading}
          deletingId={deletingId}
        />}
        {!catalogError && pageCount > 1 && <nav aria-label="Dataset catalog pages" className="dataset-search-controls">
          <button type="button" className="btn-hud-secondary" disabled={isLoading || page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pageCount}</span>
          <button type="button" className="btn-hud-secondary" disabled={isLoading || page === pageCount} onClick={() => setPage(page + 1)}>Next</button>
        </nav>}
      </div>

      </section></div>
      {selectedDataset && <div className="ledger-tools">
        <Link className="btn-refresh" to={'/inspection?datasetId=' + encodeURIComponent(selectedDataset._id)}>Inspect quality and compare versions</Link>
        <Link className="btn-refresh" to={'/synthesizer?datasetId=' + encodeURIComponent(selectedDataset._id)}>Use this dataset in the lab</Link>
      </div>}
      {selectedDataset && (
        <ColumnProfilerTable
          columns={selectedDataset.columns || []}
          datasetName={selectedDataset.name}
          rowCount={selectedDataset.rowCount}
          headers={selectedDataset.headers || selectedDataset.columns?.map((c) => c.name) || []}
          targetColumn={selectedDataset.targetColumn || ''}
          onTargetChange={handleTargetChange}
          isUpdatingTarget={isUpdatingTarget}
        />
      )}

      {/* 5. 20-Row Matrix Preview Table */}
      {selectedDataset && inspectionError && <div role="alert" className="dataset-state-card">
        <p>Could not load preview rows. {inspectionError}</p>
        <button type="button" onClick={() => setPreviewAttempt(previous => previous + 1)}>Retry preview</button>
      </div>}
      {selectedDataset && !inspectionError && (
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
