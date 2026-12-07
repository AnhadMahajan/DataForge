import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import './exports.css';
import { getAuthToken } from '../../api/client';
import {
  getAuditLogs,
  getExportFormats,
  listExportableJobs,
  exportCsv,
  exportJson,
  exportSql,
} from './exportService';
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
  includeDropTable: false,
};

export default function ExportsPage() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('jobId') || '';
  const isAuthenticated = Boolean(getAuthToken());

  const [selectedFormat, setSelectedFormat] = useState('csv');
  const [options, setOptions] = useState({ ...DEFAULT_OPTIONS, jobId: initialJobId });
  const [jobs, setJobs] = useState([]);
  const [logs, setLogs] = useState([]);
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

  const refreshLogsAndJobs = useCallback(async () => {
    if (!getAuthToken()) return;
    const [jobsRes, logsRes] = await Promise.allSettled([
      listExportableJobs(50),
      getAuditLogs(50),
    ]);

    if (jobsRes.status === 'fulfilled') {
      const list = Array.isArray(jobsRes.value?.data) ? jobsRes.value.data : [];
      setJobs(list);
      setOptions((prev) => {
        if (prev.jobId) return prev;
        return list.length > 0 ? { ...prev, jobId: list[0]._id } : prev;
      });
    }

    if (logsRes.status === 'fulfilled') {
      setLogs(Array.isArray(logsRes.value?.data) ? logsRes.value.data : []);
    }
  }, []);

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
        // Keep default stats when offline
      });
    refreshLogsAndJobs();
    return () => {
      active = false;
    };
  }, [refreshLogsAndJobs]);

  const handleExport = async () => {
    setIsExporting(true);
    setStatusMessage(null);

    try {
      if (!getAuthToken()) {
        throw new Error('Please sign in first to export jobs and view audit logs.');
      }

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
          includeDropTable: Boolean(options.includeDropTable),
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

      await refreshLogsAndJobs();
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
            Export synthetic datasets in RFC-4180 CSV, structured JSON, or PostgreSQL DDL and
            review compliance events.
          </p>
        </div>
        <ExportStatsBar
          formatCount={formatStats.formatCount}
          dialectCount={formatStats.dialectCount}
        />
      </header>

      {!isAuthenticated && (
        <div className="export-status-banner">
          <Link to="/auth" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Sign in</Link>{' '}
          to select your synthesis jobs, download exports, and view your compliance audit trail.
        </div>
      )}

      <div className="delivery-layout">
        <section>
          <h2>File format</h2>
          <FormatSelectorCards
            selectedFormat={selectedFormat}
            onSelectFormat={setSelectedFormat}
          />
        </section>
        <section>
          <h2>Delivery settings</h2>
          <ExportOptionsPanel
            selectedFormat={selectedFormat}
            options={options}
            jobs={jobs}
            onChange={setOptions}
            onExport={handleExport}
            isExporting={isExporting}
            hasPreview={Boolean(previewState.content)}
            onOpenPreview={() => setPreviewState((prev) => ({ ...prev, isOpen: true }))}
          />
        </section>
      </div>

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

      <AuditLogTable logs={logs} />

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
