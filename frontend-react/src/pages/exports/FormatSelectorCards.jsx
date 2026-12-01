const EXPORT_FORMATS = [
  {
    id: 'csv',
    badge: 'RFC-4180',
    title: 'RFC-4180 CSV',
    description:
      'Comma- or custom-delimited flat file with proper quoting, escaping, and header row.',
  },
  {
    id: 'json',
    badge: 'JSON',
    title: 'Structured JSON',
    description:
      'Pretty-printed JSON array of synthetic records with schema metadata for API pipelines.',
  },
  {
    id: 'sql',
    badge: 'SQL DDL',
    title: 'Relational SQL DDL',
    description:
      'CREATE TABLE schema plus batched INSERT statements for PostgreSQL, MySQL, or SQLite.',
  },
];

export default function FormatSelectorCards({ selectedFormat, onSelectFormat }) {
  return (
    <div className="format-cards-grid" role="radiogroup" aria-label="Export format">
      {EXPORT_FORMATS.map((fmt) => {
        const isActive = selectedFormat === fmt.id;
        return (
          <button
            key={fmt.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            className={`format-card ${isActive ? 'format-card--active' : ''}`}
            onClick={() => onSelectFormat(fmt.id)}
          >
            <div className="format-card-top">
              <span className="format-card-badge">{fmt.badge}</span>
              {isActive && <span className="format-card-check">SELECTED</span>}
            </div>
            <div className="format-card-title">{fmt.title}</div>
            <p className="format-card-desc">{fmt.description}</p>
          </button>
        );
      })}
    </div>
  );
}
