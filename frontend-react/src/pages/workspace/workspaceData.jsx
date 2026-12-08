import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import './workspace.css';

export const PAGE_SIZE = 12;
const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 });
export function number(value) {
  return Number.isFinite(value) ? numbers.format(value) : '—';
}
export function date(value) {
  if (!value) return '—';
  const instant = new Date(value);
  return Number.isNaN(instant.getTime()) ? '—' : instant.toLocaleString();
}

export function useWorkspaceRequest(url) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt(n => n + 1), []);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    apiRequest(url, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult({ url, attempt, data }); })
      .catch(error => { if (!controller.signal.aborted) setResult({ url, attempt, error: error.message }); });
    return () => controller.abort();
  }, [url, attempt]);
  const current = result?.url === url && result.attempt === attempt ? result : null;
  return { data: current?.data, error: current?.error, loading: Boolean(url && !current), reload };
}

export function RequestStatus({ request, label }) {
  if (request.error) return <div className="ledger-notice" role="alert">
    <p>{request.error}</p><button type="button" onClick={request.reload}>Try again</button>
  </div>;
  if (request.loading) return <p className="ledger-notice" role="status">Loading {label}…</p>;
  return null;
}

export function Pager({ page, pages, setPage }) {
  if (pages < 2 && page === 1) return null;
  return <nav className="ledger-pager" aria-label="Results pages">
    <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    <span>Page {page}{pages >= page ? ' of ' + pages : ''}</span>
    <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
  </nav>;
}
