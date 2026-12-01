import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, FileText, X, AlertCircle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

export default function UploadDropzone({ onUpload, isUploading = false, uploadError = null, uploadSuccess = null }) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [datasetName, setDatasetName] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [validationError, setValidationError] = useState(null);
  const fileInputRef = useRef(null);

  const validateAndSetFile = useCallback((file) => {
    if (!file) return;

    setValidationError(null);
    const validExtensions = ['.csv', '.json'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!isValid) {
      setValidationError('Unsupported format. Please upload a valid .csv or .json dataset.');
      return;
    }

    setSelectedFile(file);
    // Suggest default dataset name from file name without extension
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    setDatasetName(baseName);
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleClearFile = (e) => {
    e?.stopPropagation();
    setSelectedFile(null);
    setDatasetName('');
    setTargetColumn('');
    setValidationError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;

    if (onUpload) {
      await onUpload({
        file: selectedFile,
        name: datasetName.trim() || selectedFile.name,
        targetColumn: targetColumn.trim() || undefined,
      });
      // Clear after successful upload
      handleClearFile();
    }
  };

  const fileExt = selectedFile
    ? selectedFile.name.split('.').pop()?.toUpperCase() || 'DATA'
    : '';

  return (
    <div className="dataset-dropzone-container">
      {/* Drop area */}
      <div
        className={`dataset-dropzone ${isDragging ? 'is-dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="dataset-dropzone-input"
          onChange={handleFileChange}
          style={{ display: selectedFile ? 'none' : 'block' }}
        />

        <div className="dataset-dropzone-icon-box">
          <UploadCloud size={28} />
        </div>

        <div className="dataset-dropzone-prompt">
          <span>Choose a dataset</span> or drag &amp; drop it here
        </div>
        <div className="dataset-dropzone-hint">
          Accepts CSV (RFC 4180 standard) or JSON records • Up to 15MB
        </div>
      </div>

      {/* Validation warning */}
      {validationError && (
        <div className="dataset-alert-banner error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={16} />
          <span>{validationError}</span>
        </div>
      )}

      {/* Selected file information card */}
      {selectedFile && (
        <div className="dataset-file-card">
          <div className="dataset-file-details">
            <span className="dataset-file-ext-badge">.{fileExt}</span>
            <div className="dataset-file-info">
              <span className="dataset-file-name" title={selectedFile.name}>
                {selectedFile.name}
              </span>
              <span className="dataset-file-size">
                {formatBytes(selectedFile.size)} • Ready for profiling
              </span>
            </div>
          </div>

          <div className="dataset-file-actions">
            <button
              type="button"
              className="btn-hud-secondary"
              onClick={handleClearFile}
              disabled={isUploading}
              title="Remove file"
            >
              <X size={15} />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {/* Ingestion Configuration Form */}
      {selectedFile && (
        <form onSubmit={handleSubmit}>
          <div className="dataset-upload-form">
            <div className="dataset-field-group">
              <label className="dataset-field-label" htmlFor="dataset-name-input">
                Dataset Display Name
              </label>
              <input
                id="dataset-name-input"
                type="text"
                className="dataset-input"
                placeholder="e.g. Q4 Telemetry Batch"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                disabled={isUploading}
                maxLength={120}
              />
            </div>

            <div className="dataset-field-group">
              <label className="dataset-field-label" htmlFor="target-column-input">
                Target Column (Optional)
              </label>
              <input
                id="target-column-input"
                type="text"
                className="dataset-input"
                placeholder="e.g. churn or default_flag"
                value={targetColumn}
                onChange={(e) => setTargetColumn(e.target.value)}
                disabled={isUploading}
              />
            </div>
          </div>

          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn-hud-secondary"
              onClick={handleClearFile}
              disabled={isUploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-hud-primary"
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 size={16} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Ingesting &amp; Profiling...</span>
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  <span>Ingest &amp; Profile Dataset</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Upload error banner */}
      {uploadError && (
        <div className="dataset-alert-banner error" style={{ marginTop: '1rem' }}>
          <AlertCircle size={16} />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Upload success banner */}
      {uploadSuccess && (
        <div className="dataset-alert-banner success" style={{ marginTop: '1rem' }}>
          <CheckCircle2 size={16} />
          <span>{typeof uploadSuccess === 'string' ? uploadSuccess : 'Dataset successfully ingested and profiled!'}</span>
        </div>
      )}
    </div>
  );
}
