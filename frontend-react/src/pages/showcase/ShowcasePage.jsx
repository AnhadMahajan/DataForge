import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  Activity,
  ArrowRight,
  Database,
  FileDown,
  FlaskConical,
  MousePointerClick,
  ShieldCheck,
} from 'lucide-react';
import { getHealth } from '../../api/client';
import TiltCard from '../../components/ui/TiltCard';
import MagneticButton from '../../components/ui/MagneticButton';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

const HeroSplineStage = lazy(() => import('../../components/three/HeroSplineStage'));
const RefractiveManifoldStage = lazy(() => import('../../components/three/RefractiveManifoldStage'));

const CHAPTERS = [
  {
    id: 'observe',
    num: '01 Observe',
    title: 'Profile raw topology before touching a sample',
    desc: 'Stream RFC-4180 CSV or JSON payloads, isolate numeric vs. categorical variance, compute IQR outlier bounds, and quantify imbalance severity.',
    metrics: [
      { value: '7.54 : 1', label: 'Class imbalance ratio' },
      { value: '78 / 100', label: 'Augmentation need score' },
    ],
  },
  {
    id: 'synthesize',
    num: '02 Synthesize',
    title: 'Morph sparse pockets into covariance-faithful manifolds',
    desc: 'Run positive semi-definite Gaussian Copula Cholesky transforms, Silverman Multivariate KDE, or k-NN SMOTE-NC oversampling.',
    metrics: [
      { value: '99.9%', label: 'Spearman rank preservation' },
      { value: '42ms', label: 'Atlas job execution' },
    ],
  },
  {
    id: 'audit',
    num: '03 Audit',
    title: 'Verify zero memorization and statistical alignment',
    desc: 'Every generated matrix passes two-sample Kolmogorov-Smirnov tests, 1-Wasserstein distance, and Distance-to-Closest-Record privacy checks.',
    metrics: [
      { value: 'p = 0.74', label: 'KS distribution match' },
      { value: '0%', label: 'Exact row leakage' },
    ],
  },
  {
    id: 'benchmark',
    num: '04 Benchmark',
    title: 'Prove downstream generalization on held-out real splits',
    desc: 'Train downstream models exclusively on synthetic records and evaluate against strictly quarantined real test splits via TSTR.',
    metrics: [
      { value: '+3.4%', label: 'Held-out Macro F1 lift' },
      { value: '104.9%', label: 'TSTR utility retention' },
    ],
  },
];

const ALGORITHMS = [
  {
    name: 'Gaussian Copula',
    tag: 'Cholesky PSD',
    desc: 'Maps empirical rank CDFs into standard normal space, decomposes joint correlation via Cholesky factorization, and inverts back to real quantiles.',
    formula: 'Z ~ N(0, LLᵀ) → U = Φ(Z) → X̂ = F⁻¹(U)',
  },
  {
    name: 'Multivariate KDE',
    tag: 'Silverman h',
    desc: 'Non-parametric kernel density smoothing that captures multi-modal distributions without assuming Gaussian marginals.',
    formula: 'h = 0.9 · min(σ, IQR / 1.34) · n⁻¹/⁵',
  },
  {
    name: 'SMOTE-NC',
    tag: 'Mixed Space',
    desc: 'Synthesizes minority samples along k-nearest Euclidean segments while penalizing categorical feature mismatches.',
    formula: 'x_new = xᵢ + λ(x_zi − xᵢ), λ ~ U(0, 1)',
  },
];

const WORKBENCH_LINKS = [
  {
    to: '/datasets',
    title: 'Datasets & profiler',
    meta: 'RFC-4180 · IQR',
    desc: 'Upload tabular files, inspect column profiles, and browse row slices.',
    icon: Database,
  },
  {
    to: '/synthesizer',
    title: 'Synthesizer & TSTR lab',
    meta: '3D Manifold · Atlas',
    desc: 'Configure synthesis algorithms, inspect 3D clusters, and run TSTR audits.',
    icon: FlaskConical,
  },
  {
    to: '/exports',
    title: 'Exports & audit',
    meta: 'CSV · JSON · SQL DDL',
    desc: 'Export verified synthetic datasets to relational DDL or CSV streams.',
    icon: FileDown,
  },
  {
    to: '/auth',
    title: 'Account & access',
    meta: 'JWT · RBAC',
    desc: 'Sign in with 1-click evaluator credentials and manage session roles.',
    icon: ShieldCheck,
  },
];

export default function ShowcasePage() {
  const rootRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const lenisRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [health, setHealth] = useState({ status: 'checking', latencyMs: null });

  useEffect(() => {
    let active = true;
    getHealth()
      .then((res) => {
        if (active) {
          setHealth({
            status: res?.database?.status || res?.status || 'online',
            latencyMs: res?.database?.latencyMs ?? null,
          });
        }
      })
      .catch(() => {
        if (active) setHealth({ status: 'offline', latencyMs: null });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
      });

      ScrollTrigger.create({
        trigger: '.pipeline-section',
        start: 'top center',
        end: 'bottom center',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      CHAPTERS.forEach((chap, idx) => {
        const selector = `#chapter-${chap.id}`;
        ScrollTrigger.create({
          trigger: selector,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActiveChapter(idx),
          onEnterBack: () => setActiveChapter(idx),
        });
      });

      gsap.from('.algo-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.algo-bento-grid',
          start: 'top 80%',
        },
      });
    }, rootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const scrollToChapter = (idx, id) => {
    setActiveChapter(idx);
    const target = document.getElementById(`chapter-${id}`);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -104 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isOnline = health.status === 'connected' || health.status === 'online';

  return (
    <div ref={rootRef} className="showcase-root">
      <header className="showcase-nav">
        <div className="showcase-nav-left">
          <Link to="/" className="showcase-brand">
            <Activity size={16} strokeWidth={1.5} color="var(--accent-emerald)" />
            <span>DataForge</span>
          </Link>
          <nav className="showcase-links" aria-label="Showcase navigation">
            <Link to="/datasets" className="showcase-link">
              Datasets
            </Link>
            <Link to="/synthesizer" className="showcase-link">
              Synthesizer lab
            </Link>
            <Link to="/exports" className="showcase-link">
              Exports &amp; audit
            </Link>
            <Link to="/auth" className="showcase-link">
              Account
            </Link>
          </nav>
        </div>

        <div className="showcase-nav-right">
          <span className="telemetry-pill">
            <span className={`telemetry-dot ${isOnline ? '' : 'offline'}`} />
            <span>
              {isOnline
                ? `Atlas ${health.latencyMs ? `${health.latencyMs}ms` : 'online'}`
                : `Atlas ${health.status}`}
            </span>
          </span>
          <MagneticButton to="/synthesizer" variant="primary" style={{ height: '36px' }}>
            <span>Launch lab</span>
          </MagneticButton>
        </div>
      </header>

      {/* Split Hero with Interactive Spline 3D Scene */}
      <section className="hero-section">
        <div className="hero-copy-col">
          <span className="hero-kicker hero-reveal">Empirical tabular synthesis engine</span>
          <h1 className="hero-headline hero-reveal">
            Measure synthetic data fidelity before training
          </h1>
          <p className="hero-subhead hero-reveal">
            Generate covariance-faithful tabular data with Gaussian Copula, KDE, and SMOTE-NC,
            audit distance-to-closest-record privacy, and verify Macro F1 lift on held-out real
            splits.
          </p>

          <div className="hero-metrics-strip hero-reveal">
            <div>
              <div className="hero-metric-val">99.9%</div>
              <div className="hero-metric-lbl">Copula rank match</div>
            </div>
            <div>
              <div className="hero-metric-val">0%</div>
              <div className="hero-metric-lbl">Exact row leakage</div>
            </div>
            <div>
              <div className="hero-metric-val" style={{ color: 'var(--accent-emerald)' }}>
                +3.4%
              </div>
              <div className="hero-metric-lbl">Held-out Macro F1</div>
            </div>
          </div>

          <div className="hero-cta-row hero-reveal">
            <MagneticButton to="/synthesizer" variant="primary">
              <span>Open synthesizer lab</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </MagneticButton>
            <MagneticButton to="/datasets" variant="secondary">
              <span>Explore datasets</span>
            </MagneticButton>
          </div>
        </div>

        <div className="hero-stage-col">
          <Suspense fallback={<div style={{ width: '100%', height: '100%', background: '#090b12' }} />}>
            <HeroSplineStage />
          </Suspense>
          <div className="hero-stage-badge">
            <MousePointerClick size={13} strokeWidth={1.5} color="var(--accent-emerald)" />
            <span>Interactive Spline 3D — move pointer to engage</span>
          </div>
        </div>
      </section>

      {/* Sticky 2-Column GSAP ScrollTrigger Pipeline */}
      <section className="pipeline-section">
        <div className="section-heading-row">
          <span className="hero-kicker">4-stage verification pipeline</span>
          <h2 className="section-title">
            Every synthetic batch is audited as an empirical hypothesis
          </h2>
        </div>

        <div className="pipeline-grid">
          <div className="pipeline-steps-col">
            {CHAPTERS.map((chap, idx) => (
              <div
                key={chap.id}
                id={`chapter-${chap.id}`}
                onMouseEnter={() => setActiveChapter(idx)}
              >
                <TiltCard className={`chapter-card ${activeChapter === idx ? 'is-active' : ''}`}>
                  <div className="chapter-num">{chap.num}</div>
                  <h3 className="chapter-title">{chap.title}</h3>
                  <p className="chapter-desc">{chap.desc}</p>
                  <div className="chapter-metrics">
                    {chap.metrics.map((m) => (
                      <div key={m.label}>
                        <div className="chapter-metric-val">{m.value}</div>
                        <div className="chapter-metric-label">{m.label}</div>
                      </div>
                    ))}
                  </div>
                </TiltCard>
              </div>
            ))}
          </div>

          <div className="pipeline-sticky-col">
            <div className="sticky-stage-topbar">
              <span>{CHAPTERS[activeChapter].num} — Refractive manifold</span>
              <span style={{ color: 'var(--accent-emerald)' }}>Drag to orbit</span>
            </div>

            <div className="sticky-stage-canvas">
              <Suspense
                fallback={<div style={{ width: '100%', height: '100%', background: '#090b12' }} />}
              >
                <RefractiveManifoldStage
                  activeChapter={activeChapter}
                  scrollProgressRef={scrollProgressRef}
                />
              </Suspense>
            </div>

            <div className="sticky-stage-tabs">
              {CHAPTERS.map((chap, idx) => (
                <button
                  key={chap.id}
                  type="button"
                  className={`stage-tab-btn ${activeChapter === idx ? 'active' : ''}`}
                  onClick={() => scrollToChapter(idx, chap.id)}
                >
                  {chap.num}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Algorithms Bento */}
      <section className="showcase-band">
        <div className="section-heading-row">
          <span className="hero-kicker">Synthesis engines</span>
          <h2 className="section-title">Three complementary generative architectures</h2>
        </div>
        <div className="algo-bento-grid">
          {ALGORITHMS.map((algo) => (
            <div key={algo.name} className="algo-reveal">
              <TiltCard>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <span style={{ fontSize: '16px', fontWeight: 500 }}>{algo.name}</span>
                  <span className="algo-tag">{algo.tag}</span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {algo.desc}
                </p>
                <div className="algo-formula">{algo.formula}</div>
              </TiltCard>
            </div>
          ))}
        </div>
      </section>

      {/* Workbench Modules Directory */}
      <section className="showcase-band">
        <div className="section-heading-row">
          <span className="hero-kicker">Workbench</span>
          <h2 className="section-title">Enter the live MongoDB Atlas workspace</h2>
        </div>
        <div className="directory-grid">
          {WORKBENCH_LINKS.map(({ to, title, meta, desc, icon: Icon }) => (
            <Link key={to} to={to} className="directory-link">
              <TiltCard>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <Icon size={16} strokeWidth={1.5} color="var(--accent-emerald)" />
                  <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {meta}
                  </span>
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 500, marginBottom: '6px' }}>{title}</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {desc}
                </p>
              </TiltCard>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
