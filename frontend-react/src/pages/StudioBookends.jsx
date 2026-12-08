import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import './distribution-film.css';
import './bookends.css';

export function OpeningSection({ still, onToggleMotion }) {
  const film = useRef(null);
  const [filmRequested, setFilmRequested] = useState(!still);
  useEffect(() => {
    if (!still) setFilmRequested(true);
  }, [still]);
  useEffect(() => {
    const video = film.current;
    if (!video || still) return;
    let onScreen = false;
    function syncPlayback() {
      if (onScreen && !document.hidden) {
        video.play().catch(() => { /* The poster remains available when autoplay is restricted. */ });
      } else {
        video.pause();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      video.pause();
    };
  }, [still, filmRequested]);
  return <section id="opening" className="film-rail" data-motion={still ? 'off' : 'on'} aria-labelledby="film-title">
    <div className="film-stage">
      <figure className="film-print" aria-label="Illustrative density contours. Silver is the source distribution. Copper is the generated distribution.">
        {!filmRequested ? <img src="/engine/distribution-study.webp" alt="" width="960" height="704"/> :
          <video ref={film} muted loop playsInline preload="metadata" width="960" height="704"
            poster="/engine/distribution-study.webp" src="/engine/distribution-study.mp4" aria-hidden="true"/>}
      </figure>
      <div className="film-copy">
        <h1 id="film-title">Synthetic<br/>data studio<span>.</span></h1>
        <p>Start with a table. Generate fresh rows, then measure how much predictive signal survives on a real holdout.</p>
        <Link className="film-launch" to="/synthesizer">Open Synthesizer <ArrowUpRight size={19}/></Link>
      </div>
      <div className="film-credit"><span>Distribution study</span><small><i/> Source <i/> Generated</small></div>
      <div className="film-controls">
        <a href="#holdout-engine"><ArrowDown size={17}/> Inside the holdout engine</a>
        <button type="button" aria-pressed={!still} onClick={onToggleMotion}>{still ? <Play size={14}/> : <Pause size={14}/>} {still ? 'Play motion' : 'Pause motion'}</button>
      </div>
    </div>
  </section>;
}

export function ClosingSection() {
  return <section className="studio-closing" aria-labelledby="closing-heading">
    <div className="closing-copy">
      <p className="signature-kicker"><i aria-hidden="true"/> Your first experiment</p>
      <h2 id="closing-heading">What will your<br/><em>rows remember?</em></h2>
      <p>Start with a table and one column you want to predict. Give the original rows and the synthetic rows the same task.</p>
      <Link className="signature-launch" to="/synthesizer">Open Synthesizer <ArrowRight size={18}/></Link>
    </div>
    <aside className="bench-note" aria-label="Example benchmark design">
      <div className="bench-note-heading"><span>Bench notes</span><span>Example</span></div>
      <h3>Can synthetic rows predict customer churn?</h3>
      <dl>
        <div><dt>Target</dt><dd>Whether a customer leaves</dd></div>
        <div><dt>Train</dt><dd>One model on real rows, another on generated rows</dd></div>
        <div><dt>Compare</dt><dd>Both predictions on the same real holdout</dd></div>
      </dl>
    </aside>
  </section>;
}

export function LandingFooter() {
  return <footer className="landing-footer">
    <div className="footer-directory">
      <div className="footer-identity"><strong>DataForge</strong><p>A workbench for synthetic tabular data.</p></div>
      <nav aria-label="Footer workspace"><h2>Workspace</h2><Link to="/synthesizer">Synthesizer</Link><Link to="/datasets">Dataset library</Link><Link to="/runs">Run history</Link><Link to="/reports">Benchmark reports</Link><Link to="/exports">Export desk</Link></nav>
      <nav aria-label="Footer studio tour"><h2>Studio tour</h2><a href="#holdout-engine">Holdout engine</a><a href="#evidence-room">Measurement room</a><a href="#instruments">Instrument drawer</a></nav>
    </div>
    <div className="footer-signoff"><span>© {new Date().getFullYear()} DataForge</span><a href="#site-header">Back to top <ArrowUp size={15}/></a></div>
  </footer>;
}
