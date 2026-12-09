export default function AuditLogTable({ logs = [] }) {
  return (
    <section className="audit-card" aria-label="Compliance Audit Log">
      <div className="audit-card-header">
        <h2 className="audit-card-title">Compliance Audit Trail</h2>
        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {logs.length} EVENTS
        </span>
      </div>

      {logs.length === 0 && <p>No audit events loaded.</p>}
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
