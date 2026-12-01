import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Database,
  FileDown,
  FlaskConical,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { getHealth } from '../api/client';

const navItems = [
  { to: '/', label: '3D Showcase', icon: LayoutDashboard, end: true },
  { to: '/datasets', label: 'Datasets', icon: Database },
  { to: '/synthesizer', label: 'Synthesizer lab', icon: FlaskConical },
  { to: '/exports', label: 'Exports & audit', icon: FileDown },
  { to: '/auth', label: 'Account', icon: ShieldCheck },
];

export default function Layout() {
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

  const isOnline = health.status === 'connected' || health.status === 'online';

  return (
    <div className="hud-shell">
      <aside className="hud-sidebar">
        <div className="hud-brand">
          <Activity size={16} strokeWidth={1.5} color="var(--accent-emerald)" />
          <span>DataForge</span>
        </div>

        <nav className="hud-nav" aria-label="Primary">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `hud-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} strokeWidth={1.5} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="telemetry-pill" title="MongoDB Atlas connection status">
          <span className={`telemetry-dot ${isOnline ? '' : 'offline'}`} />
          <span>
            {isOnline
              ? `Atlas ${health.latencyMs ? `${health.latencyMs}ms` : 'online'}`
              : `Atlas ${health.status}`}
          </span>
        </div>
      </aside>

      <div className="hud-main">
        <header className="hud-topbar">
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Tabular synthetic data workbench
          </span>
          <span className="mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            data-forge-mocha.vercel.app
          </span>
        </header>

        <main className="hud-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
