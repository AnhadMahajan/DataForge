import { Link } from 'react-router-dom';
import { Database, FileDown, FlaskConical, ShieldCheck } from 'lucide-react';

const modules = [
  {
    title: 'Auth & RBAC Security',
    path: '/auth',
    owner: 'Teammate 1',
    desc: 'Login, registration, JWT session management, and role-based access indicators.',
    icon: ShieldCheck,
    color: '#10b981',
  },
  {
    title: 'Dataset Ingestion & Profiler',
    path: '/datasets',
    owner: 'Teammate 2',
    desc: 'CSV/JSON upload dropzone, schema explorer, and column statistical profiles.',
    icon: Database,
    color: '#06b6d4',
  },
  {
    title: 'Exports & Audit Logs',
    path: '/exports',
    owner: 'Teammate 3',
    desc: 'RFC-4180 CSV, JSON, SQL DDL exporter, compliance audit logs, and settings.',
    icon: FileDown,
    color: '#6366f1',
  },
  {
    title: 'Synthesizer & TSTR Lab',
    path: '/synthesizer',
    owner: 'Lead Integration',
    desc: 'Gaussian Copula, KDE, SMOTE-NC synthesis and Train-on-Synthetic Test-on-Real evaluation.',
    icon: FlaskConical,
    color: '#f59e0b',
  },
];

export default function HomePage() {
  return (
    <div>
      <div className="hud-card" style={{ borderColor: 'var(--border-active)' }}>
        <p className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)' }}>
          [ DATAFORGE REACT MIGRATION — PHASE 2 ]
        </p>
        <h1 style={{ fontSize: '1.65rem', marginTop: '0.4rem', marginBottom: '0.5rem' }}>
          Synthetic Data Intelligence Workspace
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
          Base React + Vite shell connected to the live Express &amp; MongoDB Atlas backend. Select
          a module below or use the sidebar to navigate.
        </p>
      </div>

      <div className="hud-grid">
        {modules.map(({ title, path, owner, desc, icon: Icon, color }) => (
          <Link key={path} to={path} className="hud-card" style={{ display: 'block' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Icon size={20} color={color} />
              <span
                className="mono"
                style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}
              >
                {owner}
              </span>
            </div>
            <h2 style={{ fontSize: '1.05rem', marginTop: '0.75rem', marginBottom: '0.4rem' }}>
              {title}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem', lineHeight: 1.5 }}>
              {desc}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
