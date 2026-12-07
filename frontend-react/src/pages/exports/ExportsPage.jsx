import { useState, useEffect } from 'react';
import './exports.css';
import { getExportFormats, exportCsv, exportJson, exportSql } from './exportService';
import { triggerBlobDownload } from './downloadHelper';
import ExportStatsBar from './ExportStatsBar';
import FormatSelectorCards from './FormatSelectorCards';
import ExportOptionsPanel from './ExportOptionsPanel';
import CodePreviewModal from './CodePreviewModal';
import AuditLogTable from './AuditLogTable';

const DEFAULT_OPTIONS = {
  jobId: '',
  targetName: 'synthetic_records',
  dialect: 'postgresql',
  delimiter: ',',
};

export default function ExportsPage() {
  const [selectedFormat, setSelectedFormat] = useState('csv');
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [formatStats, setFormatStats] = useState({ formatCount: 3, dialectCount: 1 });
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [previewState, setPreviewState] = useState({
    isOpen: false,
    title: '',
    content: '',
    filename: '',
    mimeType: 'text/plain;charset=utf-8',
  });

  useEffect(() => {
    let active = true;
    getExportFormats()
      .then((res) => {
        if (!active || !res) return;
        const formats = Array.isArray(res.formats) ? res.formats.length : 3;
        const dialects = Array.isArray(res.dialects) ? res.dialects.length : 1;
        setFormatStats({ formatCount: formats, dialectCount: dialects });
      })
      .catch(() => {
        // Keep default stats when offline or unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  const handleExport = async () => {
    setIsExporting(true);
    setStatusMessage(null);

    try {
      if (selectedFormat === 'csv') {
        const res = await exportCsv({
          jobId: options.jobId,
          filename: `${options.targetName}.csv`,
          delimiter: options.delimiter,
        });
        const csvText = typeof res === 'string' ? res : res.csv || res.content || JSON.stringify(res, null, 2);
        triggerBlobDownload(csvText, `${options.targetName}.csv`, 'text/csv;charset=utf-8');
        setStatusMessage({ type: 'success', text: `Downloaded ${options.targetName}.csv` });
      } else if (selectedFormat === 'json') {
        const res = await exportJson({
          jobId: options.jobId,
          filename: `${options.targetName}.json`,
        });
        const jsonText = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
        setPreviewState({
          isOpen: true,
          title: `JSON Preview — ${options.targetName}.json`,
          content: jsonText,
          filename: `${options.targetName}.json`,
          mimeType: 'application/json;charset=utf-8',
        });
        setStatusMessage({ type: 'success', text: 'JSON export generated and ready for preview.' });
      } else {
        const res = await exportSql({
          jobId: options.jobId,
          tableName: options.targetName,
          dialect: options.dialect,
          filename: `${options.targetName}.sql`,
        });
        const sqlText = typeof res === 'string' ? res : res.sql || res.ddl || JSON.stringify(res, null, 2);
        setPreviewState({
          isOpen: true,
          title: `SQL DDL Preview (${options.dialect}) — ${options.targetName}.sql`,
          content: sqlText,
          filename: `${options.targetName}.sql`,
          mimeType: 'application/sql;charset=utf-8',
        });
        setStatusMessage({ type: 'success', text: `SQL DDL (${options.dialect}) generated.` });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Export failed. Please verify the Job ID and try again.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="exports-page">
      <header className="exports-header">
        <div>
          <p className="exports-kicker">Exports &amp; audit</p>
          <h1 className="exports-title">Export desk</h1>
          <p className="exports-subtitle">
            Export synthetic datasets in RFC-4180 CSV, structured JSON, or relational SQL DDL and
            review compliance events.
          </p>
        </div>
        <ExportStatsBar
          formatCount={formatStats.formatCount}
          dialectCount={formatStats.dialectCount}
        />
      </header>

      <div className="delivery-layout"><section><h2>File format</h2>
      <FormatSelectorCards
        selectedFormat={selectedFormat}
        onSelectFormat={setSelectedFormat}
      />

      </section><section><h2>Delivery settings</h2>
      <ExportOptionsPanel
        selectedFormat={selectedFormat}
        options={options}
        onChange={setOptions}
        onExport={handleExport}
        isExporting={isExporting}
        hasPreview={Boolean(previewState.content)}
        onOpenPreview={() => setPreviewState((prev) => ({ ...prev, isOpen: true }))}
      />

      </section></div>
      {statusMessage && (
        <div
          className={`export-status-banner ${
            statusMessage.type === 'error'
              ? 'export-status-banner--error'
              : 'export-status-banner--success'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <AuditLogTable />

      <CodePreviewModal
        isOpen={previewState.isOpen}
        title={previewState.title}
        content={previewState.content}
        onClose={() => setPreviewState((prev) => ({ ...prev, isOpen: false }))}
        onDownload={() =>
          triggerBlobDownload(previewState.content, previewState.filename, previewState.mimeType)
        }
      />
    </div>
  );
}
