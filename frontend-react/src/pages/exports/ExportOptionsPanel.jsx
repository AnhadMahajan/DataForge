export default function ExportOptionsPanel({
  selectedFormat,
  options,
  jobs = [],
  onChange,
  onExport,
  isExporting,
  hasPreview,
  onOpenPreview,
}) {
  const handleField = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    onChange({ ...options, [field]: value });
  };

  return (
    <form
      className="export-options-panel"
      onSubmit={(e) => {
        e.preventDefault();
        onExport();
      }}
    >
      <div className="export-options-grid">
        <div className="export-field">
          <label htmlFor="export-job-select">Synthesis Job</label>
          {jobs.length > 0 || options.jobId ? (
            <select
              id="export-job-select"
              className="export-select"
              value={options.jobId}
              onChange={handleField('jobId')}
              required
            >
              <option value="">Select a synthesis job</option>
              {options.jobId && !jobs.some(job => job._id === options.jobId) && (
                <option value={options.jobId}>Selected run · {options.jobId}</option>
              )}
              {jobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.name} · {job.algorithm} · {job.rowCount} rows ({job._id.slice(-6)})
                </option>
              ))}
            </select>
          ) : (
            <select id="export-job-select" className="export-select" disabled>
              <option>Run synthesis to create an exportable job</option>
            </select>
          )}
        </div>

        <div className="export-field">
          <label htmlFor="export-target-name">
            {selectedFormat === 'sql' ? 'SQL Table Name' : 'Output Filename'}
          </label>
          <input
            id="export-target-name"
            className="export-input"
            type="text"
            value={options.targetName}
            onChange={handleField('targetName')}
            placeholder={selectedFormat === 'sql' ? 'synthetic_records' : 'dataforge_export'}
            required
          />
        </div>

        <div className="export-field">
          <label htmlFor="export-dialect">SQL Dialect</label>
          <select
            id="export-dialect"
            className="export-select"
            value={options.dialect}
            onChange={handleField('dialect')}
            disabled={selectedFormat !== 'sql'}
          >
            <option value="postgresql">postgresql</option>
          </select>
        </div>

        <div className="export-field">
          <label htmlFor="export-delimiter">CSV Delimiter</label>
          <select
            id="export-delimiter"
            className="export-select"
            value={options.delimiter}
            onChange={handleField('delimiter')}
            disabled={selectedFormat !== 'csv'}
          >
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (\t)</option>
            <option value="|">Pipe (|)</option>
          </select>
        </div>
      </div>

      {selectedFormat === 'sql' && (
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <input
            type="checkbox"
            checked={Boolean(options.includeDropTable)}
            onChange={handleField('includeDropTable')}
          />
          <span>Include <code>DROP TABLE IF EXISTS</code> statement</span>
        </label>
      )}

      <div className="export-actions-row">
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="submit" className="export-btn-primary" disabled={isExporting || !options.jobId}>
            {isExporting ? 'Generating Export...' : `Generate ${selectedFormat.toUpperCase()} Export`}
          </button>

          {hasPreview && (
            <button type="button" className="export-btn-secondary" onClick={onOpenPreview}>
              Preview Output
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
