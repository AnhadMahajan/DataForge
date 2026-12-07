import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Activity, ArrowRight, ArrowUp, Menu, X } from 'lucide-react';
import { getHealth } from '../../api/client';
import AmbientCursorSpotlight from '../../components/ui/AmbientCursorSpotlight';
import IntroCurtain from '../../components/ui/IntroCurtain';
import MagneticButton from '../../components/ui/MagneticButton';
import InteractiveBenchPreview from './InteractiveBenchPreview';
import EngineInteractiveLab from './EngineInteractiveLab';
import IntegrityCircuitSection from './IntegrityCircuitSection';
import WorkbenchPortalIndex from './WorkbenchPortalIndex';
import './showcase.css';

gsap.registerPlugin(ScrollTrigger);

const HeroSplineStage = lazy(() => import('../../components/three/HeroSplineStage'));
const RefractiveManifoldStage = lazy(() => import('../../components/three/RefractiveManifoldStage'));
const FooterHorizon3D = lazy(() => import('../../components/three/FooterHorizon3D'));

const MARQUEE_ITEMS = [
  'GAUSSIAN COPULA · CHOLESKY PSD',
  'SILVERMAN MULTIVARIATE KDE',
  'SMOTE-NC MIXED MANIFOLD',
  'TWO-SAMPLE KOLMOGOROV-SMIRNOV',
  '1-WASSERSTEIN EARTH MOVER DISTANCE',
  'DCR ZERO MEMORIZATION AUDIT',
  'TSTR HELD-OUT MACRO F1 BENCHMARK',
  'RFC-4180 · SQL DDL · JSON EXPORT',
];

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

export default function ShowcasePage() {
  const rootRef = useRef(null);
  const progressBarRef = useRef(null);
  const laserFillRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const lenisRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        delay: 0.45,
        ease: 'power3.out',
      });

      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${self.progress})`;
          }
        },
      });

      ScrollTrigger.create({
        trigger: '.pipeline-section',
        start: 'top center',
        end: 'bottom center',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          if (laserFillRef.current) {
            laserFillRef.current.style.transform = `scaleY(${self.progress})`;
          }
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
    }, rootRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const scrollToTarget = (selector, offset = -92) => {
    setMobileMenuOpen(false);
    const el = document.querySelector(selector);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToChapter = (idx, id) => {
    setActiveChapter(idx);
    scrollToTarget(`#chapter-${id}`, -104);
  };

  const scrollToTop = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const isOnline = health.status === 'connected' || health.status === 'online';

  return (
    <div ref={rootRef} className="showcase-root">
      <IntroCurtain />
      <AmbientCursorSpotlight />
      <div ref={progressBarRef} className="scroll-progress-bar" />

      {/* Floating Glass Navbar */}
      <header className="showcase-nav">
        <div className="showcase-nav-left">
          <Link to="/" className="showcase-brand">
            <Activity size={16} strokeWidth={1.75} color="var(--accent-emerald)" />
            <span>DataForge</span>
          </Link>
          <nav className="showcase-links" aria-label="Primary showcase navigation">
            <button
              type="button"
              className="showcase-link"
              onClick={() => scrollToTarget('#pipeline')}
            >
              Pipeline
            </button>
            <button
              type="button"
              className="showcase-link"
              onClick={() => scrollToTarget('#sandbox')}
            >
              Benchmark
            </button>
            <button
              type="button"
              className="showcase-link"
              onClick={() => scrollToTarget('#engines')}
            >
              3D Surfaces
            </button>
            <button
              type="button"
              className="showcase-link"
              onClick={() => scrollToTarget('#integrity')}
            >
              Integrity
            </button>
            <Link to="/datasets" className="showcase-link">
              Datasets
            </Link>
          </nav>
        </div>

        <div className="showcase-nav-right">
          <span className="telemetry-pill nav-telemetry-hide">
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
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="mobile-drawer"
          >
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => scrollToTarget('#pipeline')}
            >
              Pipeline (3D Manifold)
            </button>
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => scrollToTarget('#engines')}
            >
              3D Synthesis Surfaces
            </button>
            <Link to="/datasets" className="mobile-drawer-link">
              Datasets &amp; Profiler
            </Link>
            <Link to="/synthesizer" className="mobile-drawer-link">
              Synthesizer &amp; TSTR Lab
            </Link>
            <Link to="/exports" className="mobile-drawer-link">
              Exports &amp; Audit
            </Link>
            <Link to="/auth" className="mobile-drawer-link">
              Account &amp; RBAC
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 1: Full-Bleed Latent Particle Sphere Hero */}
      <section className="hero-section">
        <div className="hero-copy-col">
          <span className="hero-kicker hero-reveal">
            <span className="hero-kicker-dot" />
            <span>Empirical tabular synthesis engine</span>
          </span>
          <h1 className="hero-headline hero-reveal">
            Measure synthetic data{' '}
            <span className="hero-headline-accent">before you train.</span>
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
            <MagneticButton variant="secondary" onClick={() => scrollToTarget('#pipeline')}>
              <span>Inspect 3D pipeline</span>
            </MagneticButton>
          </div>
        </div>

        <div className="hero-stage-col">
          <Suspense fallback={<div style={{ width: '100%', height: '100%' }} />}>
            <HeroSplineStage />
          </Suspense>
        </div>
      </section>

      {/* Section 2: Telemetry Marquee */}
      <div className="marquee-band" aria-hidden="true">
        <div className="marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="marquee-item">
              <span className="marquee-sep">/</span>
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Section 3: Sticky 2-Column GSAP ScrollTrigger Pipeline */}
      <section id="pipeline" className="pipeline-section">
        <div className="section-heading-row">
          <span className="hero-kicker">4-stage verification pipeline</span>
          <h2 className="section-title">
            Every synthetic batch is audited as an empirical hypothesis
          </h2>
          <p className="section-desc">
            Scroll through each stage to watch the refractive covariance manifold transform from
            raw imbalanced ingestion to verified downstream generalization.
          </p>
        </div>

        <div className="pipeline-grid">
          <div className="pipeline-steps-col">
            <div className="pipeline-laser-track" aria-hidden="true">
              <div ref={laserFillRef} className="pipeline-laser-fill" />
            </div>

            {CHAPTERS.map((chap, idx) => (
              <div
                key={chap.id}
                id={`chapter-${chap.id}`}
                className={`chapter-step-item ${activeChapter === idx ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveChapter(idx)}
                onClick={() => scrollToChapter(idx, chap.id)}
              >
                <span className="chapter-step-dot" />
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
                fallback={<div style={{ width: '100%', height: '100%', background: '#080a10' }} />}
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

      {/* Section 4: Interactive Synthesis & Density Sandbox */}
      <section id="sandbox" className="showcase-band" style={{ paddingTop: '24px' }}>
        <InteractiveBenchPreview />
      </section>

      {/* Section 5: Live 3D Mathematical Surface Lab */}
      <section id="engines" className="showcase-band">
        <div className="section-heading-row">
          <span className="hero-kicker">Synthesis architectures</span>
          <h2 className="section-title">Inspect the generative surfaces in 3D</h2>
          <p className="section-desc">
            Select an algorithm and tune its mathematical coupling parameter to watch the live
            Three.js probability surface deform in real time.
          </p>
        </div>
        <EngineInteractiveLab />
      </section>

      {/* Section 6: Anime.js Zero-Leakage Audit Circuit */}
      <section id="integrity" className="showcase-band">
        <div className="section-heading-row">
          <span className="hero-kicker">Scientific guarantees</span>
          <h2 className="section-title">Strict quarantine against data leakage</h2>
        </div>
        <IntegrityCircuitSection />
      </section>

      {/* Section 7: Interactive Studio Index Portal (Zero Plain Cards) */}
      <section id="workspace" className="showcase-band" style={{ paddingTop: '24px' }}>
        <div className="section-heading-row" style={{ marginBottom: '28px' }}>
          <span className="hero-kicker">Atlas workbench index</span>
          <h2 className="section-title">Enter any live module directly</h2>
        </div>
        <WorkbenchPortalIndex />
      </section>

      {/* Section 8: WebGL Horizon Footer */}
      <footer className="showcase-footer">
        <Suspense fallback={null}>
          <FooterHorizon3D />
        </Suspense>

        <div className="footer-inner">
          <div className="footer-cta-panel">
            <div style={{ maxWidth: '540px' }}>
              <div className="mono" style={{ fontSize: '12px', color: 'var(--accent-emerald)' }}>
                Ready to benchmark
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(26px, 3vw, 36px)',
                  fontWeight: 600,
                  marginTop: '6px',
                  lineHeight: 1.15,
                }}
              >
                Stop guessing with synthetic data. Test it against held-out truth.
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <MagneticButton to="/synthesizer" variant="primary">
                <span>Launch synthesizer lab</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={scrollToTop}>
                <ArrowUp size={15} strokeWidth={1.5} />
                <span>Top</span>
              </MagneticButton>
            </div>
          </div>

          <div className="footer-wordmark" aria-hidden="true">
            DATAFORGE
          </div>

          <div className="footer-bottom-row">
            <span>DataForge v2.0 — Synthetic Data Intelligence &amp; TSTR Engine</span>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              <Link to="/datasets" className="showcase-link">
                Datasets
              </Link>
              <Link to="/synthesizer" className="showcase-link">
                Synthesizer
              </Link>
              <Link to="/exports" className="showcase-link">
                Exports
              </Link>
              <Link to="/auth" className="showcase-link">
                Account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
