const DEFAULT_AUDIT_LOGS = [
  {
    id: 'aud-101',
    action: 'DATASET_UPLOAD',
    actor: 'analyst@dataforge.ai',
    resource: 'financial_transactions_q4.csv',
    timestamp: '2026-12-01 15:42:10 UTC',
    status: 'VERIFIED',
  },
  {
    id: 'aud-102',
    action: 'SYNTHESIS_RUN',
    actor: 'ctgan-worker-02',
    resource: 'job:6ae0b4789ac1e085b0d6c779',
    timestamp: '2026-12-01 15:48:04 UTC',
    status: 'VERIFIED',
  },
  {
    id: 'aud-103',
    action: 'EXPORT_CSV',
    actor: 'analyst@dataforge.ai',
    resource: 'synthetic_q4_rfc4180.csv',
    timestamp: '2026-12-01 16:05:19 UTC',
    status: 'VERIFIED',
  },
  {
    id: 'aud-104',
    action: 'EXPORT_SQL',
    actor: 'compliance@dataforge.ai',
    resource: 'postgresql:synthetic_records',
    timestamp: '2026-12-01 16:18:45 UTC',
    status: 'REVIEW',
  },
];

export default function AuditLogTable({ logs = DEFAULT_AUDIT_LOGS }) {
  return (
    <section className="audit-card" aria-label="Compliance Audit Log">
      <div className="audit-card-header">
        <h2 className="audit-card-title">Compliance Audit Trail</h2>
        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {logs.length} EVENTS
        </span>
      </div>

      <div className="audit-table-wrap">
        <table className="audit-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Actor</th>
              <th>Resource</th>
              <th>Timestamp</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((entry) => {
              const isVerified = entry.status === 'VERIFIED';
              return (
                <tr key={entry.id}>
                  <td>
                    <span className="audit-action-tag">{entry.action}</span>
                  </td>
                  <td className="mono">{entry.actor}</td>
                  <td className="mono">{entry.resource}</td>
                  <td className="mono">{entry.timestamp}</td>
                  <td>
                    <span
                      className={`audit-status-badge ${
                        isVerified
                          ? 'audit-status-badge--success'
                          : 'audit-status-badge--warning'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
