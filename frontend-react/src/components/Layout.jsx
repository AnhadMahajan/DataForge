import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Layers3, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getHealth } from '../api/client';
import { LandingFooter } from '../pages/StudioBookends';

export default function Layout(){
  const {pathname}=useLocation();
  const [health,setHealth]=useState('Checking connection');
  useEffect(()=>{window.scrollTo(0,0)},[pathname]);
  const workspace=pathname!=='/';
  useEffect(()=>{if(!workspace)return;let current=true;getHealth().then(r=>{if(current)setHealth(r.database?.status==='connected'?'Database connected':'Database offline')}).catch(()=>{if(current)setHealth('API offline')});return()=>{current=false}},[workspace]);
  return <div className={workspace ? 'studio-shell' : 'studio-shell studio-front'}><a href="#main" className="skip">Skip to content</a>
    <header className="mast" id="site-header"><Link className="wordmark" to="/"><Layers3 size={28}/>DataForge</Link>
    <nav aria-label="Main navigation">{[['/','Overview'],['/datasets','Datasets'],['/synthesizer','Synthesis lab'],['/exports','Exports']].map(([to,label])=><NavLink key={to} end to={to}>{label}</NavLink>)}</nav>
    <NavLink className="account-link" to="/auth"><UserRound size={16}/> Account</NavLink></header>
    <main id="main" className={workspace?'workspace':'studio-home'}>{workspace&&<div className="work-strip"><Link to="/">DataForge studio</Link><span>{health}</span></div>}<Outlet/></main>
    {workspace ? <footer className="studio-foot"><Link to="/" className="wordmark"><Layers3 size={20}/>DataForge</Link><span>Tabular synthesis studio</span><Link to="/auth">Account ↗</Link></footer> : <LandingFooter/>}</div>
}
