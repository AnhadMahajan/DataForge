import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import MagneticButton from '../../components/ui/MagneticButton';

const BENCH_MODES = [
  {
    id: 'copula',
    label: 'Gaussian Copula',
    badge: 'Cholesky PSD',
    ksPVal: '0.74',
    ksPct: 92,
    wasserstein: '0.041',
    dcr: '0.94',
    f1Lift: '+3.4%',
    retention: '104.9%',
    verdict: 'AUGMENTATION RECOMMENDED',
    synthPath:
      'M 10 152 C 55 150, 82 54, 130 50 C 175 46, 198 118, 240 112 C 282 106, 310 66, 355 74 C 398 82, 430 148, 490 152',
    summary:
      'Matches empirical marginal quantiles and Spearman rank covariance across mixed numerical features.',
  },
  {
    id: 'kde',
    label: 'Multivariate KDE',
    badge: 'Silverman h',
    ksPVal: '0.68',
    ksPct: 87,
    wasserstein: '0.056',
    dcr: '0.96',
    f1Lift: '+2.6%',
    retention: '103.8%',
    verdict: 'AUGMENTATION RECOMMENDED',
    synthPath:
      'M 10 152 C 50 146, 86 62, 132 58 C 178 54, 196 112, 238 106 C 284 98, 314 58, 358 68 C 400 78, 434 146, 490 152',
    summary:
      'Non-parametric Silverman kernel smoothing preserves bimodal churn clusters without Gaussian assumptions.',
  },
  {
    id: 'smote',
    label: 'SMOTE-NC',
    badge: 'Mixed k-NN',
    ksPVal: '0.61',
    ksPct: 84,
    wasserstein: '0.064',
    dcr: '0.91',
    f1Lift: '+3.9%',
    retention: '105.7%',
    verdict: 'AUGMENTATION RECOMMENDED',
    synthPath:
      'M 10 152 C 58 148, 88 68, 134 64 C 180 60, 202 102, 244 96 C 286 90, 312 46, 356 54 C 402 64, 432 146, 490 152',
    summary:
      'Interpolates minority boundary regions using mixed Euclidean-nominal distance to boost minority recall.',
  },
];

const REAL_BASELINE_PATH =
  'M 10 152 C 52 150, 80 48, 128 46 C 176 44, 198 122, 240 116 C 282 110, 310 72, 354 80 C 398 88, 430 148, 490 152';

export default function InteractiveBenchPreview() {
  const [selectedId, setSelectedId] = useState('copula');
  const active = BENCH_MODES.find((m) => m.id === selectedId) || BENCH_MODES[0];

  return (
    <div className="sandbox-shell">
      <div className="sandbox-topbar">
        <div>
          <div className="mono" style={{ fontSize: '12px', color: 'var(--accent-emerald)' }}>
            Interactive distribution preview
          </div>
          <h3 style={{ fontSize: '20px', fontWeight: 500, marginTop: '4px' }}>
            Compare generative fidelity on Customer Churn Benchmark (280 rows)
          </h3>
        </div>

        <div className="sandbox-tabs" role="tablist" aria-label="Synthesis engine preview">
          {BENCH_MODES.map((mode) => {
            const isSelected = mode.id === selectedId;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`sandbox-tab-btn ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedId(mode.id)}
              >
                {isSelected && (
                  <motion.span
                    layoutId="sandboxAlgoPill"
                    className="sandbox-tab-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="sandbox-grid">
        <div className="sandbox-chart-card">
          <div className="sandbox-chart-head">
            <span className="mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Marginal density overlay · MonthlyCharges &amp; Tenure
            </span>
            <div className="sandbox-legend">
              <span className="legend-item">
                <span className="legend-dot" style={{ background: '#94a3b8' }} />
                Real
              </span>
              <span className="legend-item">
                <span className="legend-dot" style={{ background: '#10b981' }} />
                {active.label}
              </span>
            </div>
          </div>

          <svg viewBox="0 0 500 176" className="sandbox-svg" aria-label="Density curve comparison">
            <defs>
              <linearGradient id="synthFillGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[42, 82, 122, 152].map((y) => (
              <line
                key={y}
                x1="10"
                y1={y}
                x2="490"
                y2={y}
                stroke="rgba(238, 240, 245, 0.06)"
                strokeDasharray="4 4"
              />
            ))}

            <path
              d={REAL_BASELINE_PATH}
              fill="none"
              stroke="rgba(148, 163, 184, 0.55)"
              strokeWidth="2"
              strokeDasharray="5 5"
            />

            <motion.path
              d={`${active.synthPath} L 490 156 L 10 156 Z`}
              fill="url(#synthFillGrad)"
              animate={{ d: `${active.synthPath} L 490 156 L 10 156 Z` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />

            <motion.path
              d={active.synthPath}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.4"
              strokeLinecap="round"
              animate={{ d: active.synthPath }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {active.summary}
          </p>
        </div>

        <div className="sandbox-metrics-col">
          <div className="sandbox-metrics-grid">
            <div className="sandbox-kpi">
              <div className="sandbox-kpi-lbl">KS p-value</div>
              <div className="sandbox-kpi-val">{active.ksPVal}</div>
              <div className="sandbox-bar-track">
                <motion.div
                  className="sandbox-bar-fill"
                  animate={{ width: `${active.ksPct}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>
            </div>

            <div className="sandbox-kpi">
              <div className="sandbox-kpi-lbl">1-Wasserstein EMD</div>
              <div className="sandbox-kpi-val">{active.wasserstein}</div>
              <div className="sandbox-kpi-sub">Lower indicates closer match</div>
            </div>

            <div className="sandbox-kpi">
              <div className="sandbox-kpi-lbl">DCR Privacy Score</div>
              <div className="sandbox-kpi-val" style={{ color: '#06b6d4' }}>
                {active.dcr}
              </div>
              <div className="sandbox-kpi-sub">0% exact row duplication</div>
            </div>

            <div className="sandbox-kpi">
              <div className="sandbox-kpi-lbl">Held-out Macro F1</div>
              <div className="sandbox-kpi-val" style={{ color: 'var(--accent-emerald)' }}>
                {active.f1Lift}
              </div>
              <div className="sandbox-kpi-sub">TSTR retention {active.retention}</div>
            </div>
          </div>

          <div className="sandbox-verdict-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} strokeWidth={1.5} color="var(--accent-emerald)" />
              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                {active.verdict}
              </span>
            </div>

            <MagneticButton to="/synthesizer" variant="primary" style={{ height: '38px' }}>
              <span>Run live on Atlas</span>
              <ArrowRight size={15} strokeWidth={1.5} />
            </MagneticButton>
          </div>
        </div>
      </div>
    </div>
  );
}
