export default function ExportOptionsPanel({
  selectedFormat,
  options,
  onChange,
  onExport,
  isExporting,
  hasPreview,
  onOpenPreview,
}) {
  const handleField = (field) => (e) => {
    onChange({ ...options, [field]: e.target.value });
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
          <label htmlFor="export-job-id">Synthesis Job ID</label>
          <input
            id="export-job-id"
            className="export-input"
            type="text"
            value={options.jobId}
            onChange={handleField('jobId')}
            placeholder="6ae0b4789ac1e085b0d6c779"
            required
          />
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
            <option value="mysql">mysql</option>
            <option value="sqlite">sqlite</option>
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

      <div className="export-actions-row">
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="submit" className="export-btn-primary" disabled={isExporting}>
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
