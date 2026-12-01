import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, FileDown, FlaskConical, ShieldCheck } from 'lucide-react';
import { getAuthToken, getHealth } from '../api/client';

const modules = [
  {
    title: 'Datasets & profiler',
    path: '/datasets',
    meta: 'CSV / JSON · IQR bounds',
    desc: 'Ingest tabular files, inspect inferred column types, missingness, and row previews.',
    icon: Database,
  },
  {
    title: 'Synthesizer & TSTR lab',
    path: '/synthesizer',
    meta: 'Copula · KDE · SMOTE-NC',
    desc: 'Generate synthetic records, audit KS and DCR privacy, and run TSTR benchmarks.',
    icon: FlaskConical,
  },
  {
    title: 'Exports & audit',
    path: '/exports',
    meta: 'CSV · JSON · SQL DDL',
    desc: 'Download RFC-4180 CSV, structured JSON, or PostgreSQL and MySQL import scripts.',
    icon: FileDown,
  },
  {
    title: 'Account & access',
    path: '/auth',
    meta: 'JWT · RBAC',
    desc: 'Sign in with evaluator credentials, inspect session state, and manage roles.',
    icon: ShieldCheck,
  },
];

const PIPELINE_STAGES = [
  { step: '01 Observe', detail: 'Schema typing and outlier bounds' },
  { step: '02 Synthesize', detail: 'Copula, KDE, and SMOTE-NC' },
  { step: '03 Audit', detail: 'KS-test, Wasserstein-1, and DCR' },
  { step: '04 Benchmark', detail: 'Held-out TSTR Macro F1 lift' },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <section
        className="hud-card"
        style={{
          padding: '28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Overview</span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="telemetry-pill">
              <span className={`telemetry-dot ${dbStatus === 'connected' ? '' : 'offline'}`} />
              <span>
                Atlas {dbStatus}
                {dbLatency ? ` · ${dbLatency}ms` : ''}
              </span>
            </span>
            <span className="telemetry-pill">
              <span>{hasToken ? 'Authenticated' : 'Demo mode'}</span>
            </span>
          </div>
        </div>

        <h1
          style={{
            fontSize: '30px',
            fontWeight: 500,
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
            maxWidth: '680px',
          }}
        >
          Measure synthetic data fidelity before training
        </h1>
        <p
          style={{
            color: 'var(--text-secondary)',
            fontSize: '14px',
            lineHeight: 1.6,
            maxWidth: '640px',
          }}
        >
          Generate tabular records with Copula, KDE, or SMOTE-NC, audit statistical drift and
          memorization risk, and verify downstream generalization on held-out real splits.
        </p>

        <div style={{ display: 'flex', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
          <Link
            to="/synthesizer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              height: '36px',
              padding: '0 16px',
              borderRadius: '8px',
              background: 'var(--text-primary)',
              color: '#07080d',
              fontWeight: 500,
              fontSize: '14px',
            }}
          >
            <span>Open synthesizer lab</span>
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
          {!hasToken && (
            <Link
              to="/auth"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                height: '36px',
                padding: '0 16px',
                borderRadius: '8px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontWeight: 500,
                fontSize: '14px',
              }}
            >
              <span>Evaluator sign in</span>
            </Link>
          )}
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        {PIPELINE_STAGES.map((stage) => (
          <div
            key={stage.step}
            className="hud-card"
            style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '4px' }}
          >
            <div className="mono" style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
              {stage.step}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{stage.detail}</div>
          </div>
        ))}
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '12px',
        }}
      >
        {modules.map(({ title, path, meta, desc, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="hud-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              transition: 'border-color 150ms var(--ease-out)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Icon size={16} strokeWidth={1.5} color="var(--text-secondary)" />
              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {meta}
              </span>
            </div>
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 500, marginBottom: '4px' }}>{title}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.5 }}>
                {desc}
              </p>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}
