import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Layers3, UserRound } from 'lucide-react';
import { useEffect } from 'react';
import { LandingFooter } from '../pages/StudioBookends';
import { useSession } from '../pages/auth/Session';

const destinations = [
  ['/synthesizer', 'Synthesizer'], ['/datasets', 'Datasets'],
  ['/runs', 'Runs'], ['/reports', 'Reports'], ['/exports', 'Exports'],
];

export default function Layout() {
  const { pathname } = useLocation();
  const { user } = useSession();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const landing = pathname === '/';
  return <div className={landing ? 'studio-shell studio-front' : 'studio-shell'}>
    <a href="#main" className="skip">Skip to content</a>
    <header className="mast" id="site-header">
      <Link className="wordmark" to="/"><Layers3 size={28}/>DataForge</Link>
      <nav aria-label="Main navigation">
        {destinations.map(([to,label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
      </nav>
      <NavLink className="account-link" to="/auth"><UserRound size={16}/>{user ? 'Account' : 'Sign in'}</NavLink>
    </header>
    <main id="main" className={landing ? 'studio-home' : 'workspace'}>
      {!landing && pathname !== '/auth' && user && <div className="work-strip"><Link to="/">DataForge studio</Link><span>Your workspace</span></div>}
      <Outlet/>
    </main>
    {landing ? <LandingFooter/> : <footer className="studio-foot"><Link to="/" className="wordmark"><Layers3 size={20}/>DataForge</Link><span>Tabular synthesis studio</span><Link to="/auth">{user ? 'Account' : 'Sign in'} ↗</Link></footer>}
  </div>;
}
