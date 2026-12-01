export default function ExportStatsBar({ formatCount = 3, dialectCount = 4 }) {
  return (
    <div className="exports-stats-bar" aria-label="Export capabilities summary">
      <div className="exports-stat-pill">
        <span className="exports-stat-dot" />
        <span>Supported Formats:</span>
        <strong>{formatCount}</strong>
      </div>
      <div className="exports-stat-pill">
        <span className="exports-stat-dot exports-stat-dot--cyan" />
        <span>Dialect Count:</span>
        <strong>{dialectCount}</strong>
      </div>
      <div className="exports-stat-pill">
        <span className="exports-stat-dot exports-stat-dot--indigo" />
        <span>RFC-4180 Compliant</span>
      </div>
    </div>
  );
}
