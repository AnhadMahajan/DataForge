import { Suspense, lazy, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

const EngineSurface3D = lazy(() => import('../../components/three/EngineSurface3D'));

const ENGINE_SPECS = [
  {
    id: 'copula',
    num: '01',
    name: 'Gaussian Copula',
    tag: 'Cholesky PSD',
    formula: 'Z ~ N(0, LLᵀ)  →  U = Φ(Z)  →  X̂ = F⁻¹(U)',
    desc: 'Maps skewed empirical marginals into normal latent space, applies positive semi-definite Cholesky decomposition on correlation matrices, and inverts back to exact feature quantiles.',
    paramLabel: 'Correlation coupling (ρ)',
  },
  {
    id: 'kde',
    num: '02',
    name: 'Multivariate KDE',
    tag: 'Silverman h',
    formula: 'h = 0.9 · min(σ, IQR / 1.34) · n⁻¹/⁵',
    desc: 'Non-parametric kernel density landscape that captures bimodal pockets and asymmetric clusters without forcing normality assumptions.',
    paramLabel: 'Bandwidth smoothness (h)',
  },
  {
    id: 'smote',
    num: '03',
    name: 'SMOTE-NC',
    tag: 'Mixed k-NN',
    formula: 'x_new = xᵢ + λ(x_zi − xᵢ),  λ ~ U(0, 1)',
    desc: 'Synthesizes minority samples along k-nearest Euclidean line segments while weighting categorical feature overlap penalties.',
    paramLabel: 'Boundary interpolation (k)',
  },
];

export default function EngineInteractiveLab() {
  const [selectedId, setSelectedId] = useState('copula');
  const [intensity, setIntensity] = useState(0.7);
  const current = ENGINE_SPECS.find((e) => e.id === selectedId) || ENGINE_SPECS[0];

  return (
    <div className="engine-lab-split">
      <div className="engine-rail-col">
        {ENGINE_SPECS.map((eng) => {
          const isActive = eng.id === selectedId;
          return (
            <button
              key={eng.id}
              type="button"
              className={`engine-row-btn ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedId(eng.id)}
            >
              <div className="engine-row-head">
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '14px' }}>
                  <span className="mono engine-row-num">{eng.num}</span>
                  <span className="engine-row-title">{eng.name}</span>
                </div>
                <span className="algo-tag">{eng.tag}</span>
              </div>

              {isActive && (
                <div className="engine-row-body">
                  <p>{eng.desc}</p>
                  <div className="algo-formula">{eng.formula}</div>
                </div>
              )}
            </button>
          );
        })}

        <div className="engine-slider-bar">
          <div className="engine-slider-head">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <SlidersHorizontal size={14} color="var(--accent-emerald)" />
              <span>{current.paramLabel}</span>
            </span>
            <span className="mono" style={{ color: 'var(--accent-emerald)' }}>
              {intensity.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.25}
            max={1.0}
            step={0.05}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            aria-label={current.paramLabel}
            className="engine-range-input"
          />
        </div>
      </div>

      <div className="engine-canvas-frame">
        <div className="sticky-stage-topbar">
          <span>
            3D mathematical topology · <strong style={{ color: '#eef0f5' }}>{current.name}</strong>
          </span>
          <span style={{ color: 'var(--accent-emerald)' }}>Drag to orbit</span>
        </div>
        <div style={{ flex: 1, minHeight: '380px' }}>
          <Suspense fallback={<div style={{ height: '100%', background: '#07090f' }} />}>
            <EngineSurface3D engine={selectedId} intensity={intensity} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
