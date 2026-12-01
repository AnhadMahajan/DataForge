import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Database,
  FileDown,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import { getAuthToken, getHealth } from '../api/client';

const modules = [
  {
    title: '01 · Auth & RBAC Security',
    path: '/auth',
    tag: 'JWT + BCRYPT',
    desc: 'Sign in with 1-click evaluator credentials, inspect JWT session state, and manage RBAC roles.',
    icon: ShieldCheck,
    color: '#10b981',
  },
  {
    title: '02 · Dataset Ingestion & Profiler',
    path: '/datasets',
    tag: 'RFC-4180 + IQR',
    desc: 'Upload CSV/JSON datasets, inspect automated column typing, missingness, and 20-row previews.',
    icon: Database,
    color: '#06b6d4',
  },
  {
    title: '03 · Synthesizer & TSTR Lab',
    path: '/synthesizer',
    tag: 'COPULA / KDE / SMOTE',
    desc: 'Generate synthetic records, audit KS/Wasserstein/DCR fidelity, and run TSTR benchmarks.',
    icon: FlaskConical,
    color: '#f59e0b',
  },
  {
    title: '04 · Exports & Compliance Audit',
    path: '/exports',
    tag: 'CSV / JSON / SQL DDL',
    desc: 'Export verified synthetic datasets to RFC-4180 CSV, JSON, or PostgreSQL/MySQL DDL scripts.',
    icon: FileDown,
    color: '#6366f1',
  },
];

const PIPELINE_STAGES = [
  { step: '01 OBSERVE', detail: 'Schema typing, IQR bounds & Need Score' },
  { step: '02 SYNTHESIZE', detail: 'Gaussian Copula, KDE & SMOTE-NC' },
  { step: '03 AUDIT & TSTR', detail: 'KS-Test, Wasserstein-1, DCR & Macro F1' },
  { step: '04 EXPORT', detail: 'CSV, JSON & Relational SQL DDL' },
];

export default function HomePage() {
  const [telemetry, setTelemetry] = useState(null);
  const hasToken = Boolean(getAuthToken());

  useEffect(() => {
    let active = true;
    getHealth()
      .then((data) => {
        if (active) setTelemetry(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const dbLatency = telemetry?.database?.latencyMs;
  const dbStatus = telemetry?.database?.status || 'connecting';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="hud-card" style={{ borderColor: 'var(--border-active)' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <p className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)' }}>
            [ DATAFORGE MISSION-CONTROL — REACT v2.0 ]
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <span className="telemetry-pill">
              <Activity size={13} color="#10b981" />
              <span>
                ATLAS: {dbStatus.toUpperCase()}
                {dbLatency ? ` (${dbLatency}ms)` : ''}
              </span>
            </span>
            <span className="telemetry-pill">
              <span>SESSION: {hasToken ? 'AUTHENTICATED' : 'GUEST / DEMO'}</span>
            </span>
          </div>
        </div>

        <h1 style={{ fontSize: '1.7rem', marginTop: '0.6rem', marginBottom: '0.5rem' }}>
          Synthetic Data Intelligence &amp; Generative Synthesis Engine
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6, maxWidth: '780px' }}>
          Measure before you train. Generate mathematically verified tabular data, audit
          statistical fidelity and memorization risk, and validate downstream generalization on
          held-out real splits.
        </p>

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.1rem', flexWrap: 'wrap' }}>
          <Link
            to="/synthesizer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.6rem 1.1rem',
              borderRadius: '8px',
              background: '#10b981',
              color: '#04130d',
              fontWeight: 600,
              fontSize: '0.86rem',
            }}
          >
            <span>Launch Synthesizer Lab</span>
            <ArrowRight size={15} />
          </Link>
          {!hasToken && (
            <Link
              to="/auth"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.6rem 1.1rem',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontWeight: 600,
                fontSize: '0.86rem',
              }}
            >
              <span>1-Click Evaluator Sign In</span>
            </Link>
          )}
        </div>
      </div>

      <div
        className="hud-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', marginTop: 0 }}
      >
        {PIPELINE_STAGES.map((stage) => (
          <div key={stage.step} className="hud-card" style={{ padding: '0.95rem 1.1rem' }}>
            <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-cyan)' }}>
              {stage.step}
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              {stage.detail}
            </div>
          </div>
        ))}
      </div>

      <div className="hud-grid" style={{ marginTop: 0 }}>
        {modules.map(({ title, path, tag, desc, icon: Icon, color }) => (
          <Link key={path} to={path} className="hud-card" style={{ display: 'block' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Icon size={20} color={color} />
              <span
                className="mono"
                style={{
                  fontSize: '0.68rem',
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-elevated)',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '4px',
                }}
              >
                {tag}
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
