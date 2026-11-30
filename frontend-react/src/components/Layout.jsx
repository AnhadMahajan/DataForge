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
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/datasets', label: 'Datasets & Profiler', icon: Database },
  { to: '/synthesizer', label: 'Synthesizer Lab', icon: FlaskConical },
  { to: '/exports', label: 'Exports & Audit', icon: FileDown },
  { to: '/auth', label: 'Auth & RBAC', icon: ShieldCheck },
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
          <Activity size={20} color="#10b981" />
          <span>DataForge</span>
          <span className="hud-brand-badge">REACT v2</span>
        </div>

        <nav className="hud-nav">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `hud-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="telemetry-pill">
          <span className={`telemetry-dot ${isOnline ? '' : 'offline'}`} />
          <span>
            {isOnline
              ? `ATLAS: ${health.latencyMs ? `${health.latencyMs}ms` : 'ONLINE'}`
              : `API: ${health.status.toUpperCase()}`}
          </span>
        </div>
      </aside>

      <div className="hud-main">
        <header className="hud-topbar">
          <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            [ MISSION-CONTROL WORKSPACE ]
          </span>
          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>
            API: data-forge-mocha.vercel.app
          </span>
        </header>

        <main className="hud-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
