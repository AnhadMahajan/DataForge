import { useState } from 'react';

export default function CodePreviewModal({ isOpen, title, content, onClose, onDownload }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="code-modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="code-modal">
        <div className="code-modal-header">
          <span className="code-modal-title">{title}</span>
          <div className="code-modal-actions">
            <button type="button" className="export-btn-secondary" onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
            {onDownload && (
              <button type="button" className="export-btn-primary" onClick={onDownload}>
                Download File
              </button>
            )}
            <button type="button" className="export-btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        <pre className="code-preview-box">
          <code>{content}</code>
        </pre>
      </div>
    </div>
  );
}
