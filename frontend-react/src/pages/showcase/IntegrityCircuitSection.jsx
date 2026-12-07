import { useEffect, useRef, useState } from 'react';
import anime from 'animejs/lib/anime.es.js';

const PILLARS = [
  {
    num: '01',
    key: 'split',
    title: 'Zero Test Leakage Protocol',
    metric: '25% Held-Out Lock',
    desc: 'Evaluation splits are quarantined before any synthetic sampling runs — synthetic generators never observe test features or labels.',
  },
  {
    num: '02',
    key: 'variance',
    title: 'Multi-Seed Variance (μ ± σ)',
    metric: '5-Seed Envelope',
    desc: 'Reports empirical stability across randomized split seeds instead of cherry-picking a single lucky validation fold.',
  },
  {
    num: '03',
    key: 'dcr',
    title: 'DCR Privacy Floor',
    metric: '0% Exact Leakage',
    desc: 'Distance-to-Closest-Record audits ensure synthesized rows generalize population topology without memorizing source records.',
  },
  {
    num: '04',
    key: 'verdict',
    title: 'Conservative p < 0.05 Guardrail',
    metric: 'Precision Lock',
    desc: 'Flags majority-class precision cannibalization even if minority recall rises — only true net lift earns RECOMMENDED.',
  },
];

export default function IntegrityCircuitSection() {
  const [activeKey, setActiveKey] = useState('split');
  const svgRef = useRef(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          anime({
            targets: svg.querySelectorAll('.circuit-path'),
            strokeDashoffset: [anime.setDashoffset, 0],
            easing: 'easeInOutSine',
            duration: 1100,
            delay: (_, i) => i * 140,
          });
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="integrity-split">
      <div className="integrity-diagram-panel">
        <div className="sticky-stage-topbar" style={{ borderRadius: '14px 14px 0 0' }}>
          <span>Zero-leakage validation topology</span>
          <span style={{ color: 'var(--accent-emerald)' }}>Interactive trace</span>
        </div>

        <svg ref={svgRef} viewBox="0 0 540 340" className="integrity-svg">
          <path
            className="circuit-path"
            d="M 130 170 L 172 170 L 172 87 L 215 87"
            fill="none"
            stroke={activeKey === 'split' ? '#10b981' : 'rgba(238,240,245,0.22)'}
            strokeWidth={activeKey === 'split' ? '2.5' : '1.5'}
          />
          <path
            className="circuit-path"
            d="M 172 170 L 172 253 L 215 253"
            fill="none"
            stroke={activeKey === 'dcr' || activeKey === 'variance' ? '#10b981' : 'rgba(238,240,245,0.22)'}
            strokeWidth={activeKey === 'dcr' || activeKey === 'variance' ? '2.5' : '1.5'}
          />
          <path
            className="circuit-path"
            d="M 380 87 L 408 156"
            fill="none"
            stroke={activeKey === 'split' || activeKey === 'verdict' ? '#06b6d4' : 'rgba(16,185,129,0.35)'}
            strokeWidth={activeKey === 'split' || activeKey === 'verdict' ? '2.5' : '1.5'}
            strokeDasharray="6 4"
          />
          <path
            className="circuit-path"
            d="M 380 253 L 408 184"
            fill="none"
            stroke={activeKey === 'dcr' || activeKey === 'verdict' ? '#06b6d4' : 'rgba(16,185,129,0.35)'}
            strokeWidth={activeKey === 'dcr' || activeKey === 'verdict' ? '2.5' : '1.5'}
            strokeDasharray="6 4"
          />

          <g>
            <rect x="20" y="142" width="110" height="56" rx="10" fill="#0d111a" stroke="rgba(238,240,245,0.2)" />
            <text x="75" y="166" textAnchor="middle" fill="#eef0f5" fontSize="11" fontFamily="JetBrains Mono">
              RAW MATRIX
            </text>
            <text x="75" y="183" textAnchor="middle" fill="#7a8296" fontSize="10" fontFamily="JetBrains Mono">
              100% split
            </text>
          </g>

          <g>
            <rect
              x="215"
              y="56"
              width="165"
              height="62"
              rx="10"
              fill={activeKey === 'split' ? 'rgba(16,185,129,0.12)' : '#0d111a'}
              stroke={activeKey === 'split' ? '#10b981' : 'rgba(238,240,245,0.2)'}
            />
            <text x="297" y="83" textAnchor="middle" fill="#10b981" fontSize="11" fontFamily="JetBrains Mono">
              QUARANTINED TEST
            </text>
            <text x="297" y="101" textAnchor="middle" fill="#a3a9b8" fontSize="10" fontFamily="JetBrains Mono">
              25% · 0 synthetic touch
            </text>
          </g>

          <g>
            <rect
              x="215"
              y="222"
              width="165"
              height="62"
              rx="10"
              fill={activeKey === 'dcr' || activeKey === 'variance' ? 'rgba(16,185,129,0.12)' : '#0d111a'}
              stroke={activeKey === 'dcr' || activeKey === 'variance' ? '#10b981' : 'rgba(238,240,245,0.2)'}
            />
            <text x="297" y="249" textAnchor="middle" fill="#eef0f5" fontSize="11" fontFamily="JetBrains Mono">
              SYNTHESIS ENGINE
            </text>
            <text x="297" y="267" textAnchor="middle" fill="#a3a9b8" fontSize="10" fontFamily="JetBrains Mono">
              75% train + DCR audit
            </text>
          </g>

          <g>
            <rect
              x="408"
              y="138"
              width="114"
              height="64"
              rx="10"
              fill={activeKey === 'verdict' ? 'rgba(6,182,212,0.14)' : '#0d111a'}
              stroke={activeKey === 'verdict' ? '#06b6d4' : 'rgba(16,185,129,0.45)'}
            />
            <text x="465" y="165" textAnchor="middle" fill="#06b6d4" fontSize="11" fontFamily="JetBrains Mono">
              TSTR GATE
            </text>
            <text x="465" y="184" textAnchor="middle" fill="#eef0f5" fontSize="10" fontFamily="JetBrains Mono">
              p &lt; 0.05 verdict
            </text>
          </g>
        </svg>
      </div>

      <div className="integrity-list-col">
        {PILLARS.map((item) => {
          const isActive = item.key === activeKey;
          return (
            <button
              key={item.key}
              type="button"
              className={`integrity-row ${isActive ? 'active' : ''}`}
              onMouseEnter={() => setActiveKey(item.key)}
              onClick={() => setActiveKey(item.key)}
            >
              <div className="integrity-row-top">
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
                  <span className="mono integrity-num">{item.num}</span>
                  <span className="integrity-title">{item.title}</span>
                </div>
                <span className="mono integrity-metric">{item.metric}</span>
              </div>
              <p className="integrity-desc">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
