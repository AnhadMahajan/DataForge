import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Database,
  FileDown,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import { getHealth } from '../../api/client';
import TiltCard from '../../components/ui/TiltCard';
import MagneticButton from '../../components/ui/MagneticButton';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

const HeroStage3D = lazy(() => import('../../components/three/HeroStage3D'));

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
      duration: 1.15,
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
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
      });

      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      CHAPTERS.forEach((chap, idx) => {
        const selector = `#chapter-${chap.id}`;
        ScrollTrigger.create({
          trigger: selector,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveChapter(idx),
          onEnterBack: () => setActiveChapter(idx),
        });

        gsap.from(`${selector} .chapter-card`, {
          y: 36,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: selector,
            start: 'top 78%',
            toggleActions: 'play none none reverse',
          },
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const scrollToChapter = (id) => {
    const target = document.getElementById(`chapter-${id}`);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isOnline = health.status === 'connected' || health.status === 'online';

  return (
    <div ref={rootRef} className="showcase-root">
      <div className="showcase-canvas-fixed">
        <Suspense fallback={<div style={{ width: '100%', height: '100%', background: '#07080d' }} />}>
          <HeroStage3D scrollProgressRef={scrollProgressRef} />
        </Suspense>
      </div>

      <div className="showcase-vignette" />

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

      <aside className="chapter-rail" aria-label="Pipeline chapters">
        {CHAPTERS.map((chap, idx) => (
          <button
            key={chap.id}
            type="button"
            className={`rail-btn ${activeChapter === idx ? 'active' : ''}`}
            onClick={() => scrollToChapter(chap.id)}
          >
            <span className="rail-dot" />
            <span>{chap.num}</span>
          </button>
        ))}
      </aside>

      <div className="showcase-content">
        <section className="showcase-hero">
          <div className="showcase-hero-col showcase-interactive">
            <span className="showcase-kicker hero-reveal">
              Empirical tabular synthesis engine
            </span>
            <h1 className="showcase-headline hero-reveal">
              Measure synthetic data fidelity before training
            </h1>
            <p className="showcase-subhead hero-reveal">
              Generate high-dimensional tabular data with Gaussian Copula, KDE, and SMOTE-NC,
              audit privacy distance, and validate Macro F1 lift on held-out real splits.
            </p>
            <div className="showcase-cta-row hero-reveal">
              <MagneticButton to="/synthesizer" variant="primary">
                <span>Open synthesizer lab</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </MagneticButton>
              <MagneticButton to="/datasets" variant="secondary">
                <span>Explore datasets</span>
              </MagneticButton>
            </div>
            <div className="showcase-scroll-cue hero-reveal">
              <ArrowDown size={14} strokeWidth={1.5} />
              <span>Scroll to inspect pipeline topology</span>
            </div>
          </div>
        </section>

        <div className="showcase-chapters">
          {CHAPTERS.map((chap) => (
            <section key={chap.id} id={`chapter-${chap.id}`} className="chapter-section">
              <TiltCard className="chapter-card showcase-interactive">
                <div className="chapter-num">{chap.num}</div>
                <h2 className="chapter-title">{chap.title}</h2>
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
            </section>
          ))}
        </div>

        <section className="showcase-directory">
          <div className="showcase-interactive" style={{ marginBottom: '8px' }}>
            <span className="showcase-kicker">Workbench modules</span>
            <h2 style={{ fontSize: '28px', fontWeight: 500, marginTop: '6px' }}>
              Enter the live Atlas workspace
            </h2>
          </div>
          <div className="directory-grid">
            {WORKBENCH_LINKS.map(({ to, title, meta, desc, icon: Icon }) => (
              <Link key={to} to={to} className="directory-link showcase-interactive">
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
                  <h3 style={{ fontSize: '16px', fontWeight: 500, marginBottom: '6px' }}>
                    {title}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {desc}
                  </p>
                </TiltCard>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
