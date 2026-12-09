import React from 'react';
import { Search, RotateCw, X } from 'lucide-react';

export default function DatasetSearchBar({
  searchTerm = '',
  onSearchChange,
  onRefresh,
  isLoading = false,
  totalCount = null,
}) {
  const handleClear = () => {
    if (onSearchChange) {
      onSearchChange('');
    }
  };

  return (
    <div className="dataset-search-bar">
      <div className="dataset-search-input-wrapper">
        <Search size={16} className="dataset-search-icon" />
        <input
          type="text"
          className="dataset-search-input"
          aria-label="Search datasets by name"
          placeholder="Search datasets by name"
          value={searchTerm}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            style={{
              position: 'absolute',
              right: '0.75rem',
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
            title="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="dataset-search-controls">
        {totalCount !== null && (
          <span className="dataset-catalog-count">
            {totalCount} {totalCount === 1 ? 'dataset' : 'datasets'} indexed
          </span>
        )}

        <button
          type="button"
          className="btn-hud-secondary"
          onClick={onRefresh}
          disabled={isLoading}
          title="Refresh dataset catalog"
        >
          <RotateCw
            size={14}
            className={isLoading ? 'spinner' : ''}
            style={isLoading ? { animation: 'spin 1s linear infinite' } : {}}
          />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
}
