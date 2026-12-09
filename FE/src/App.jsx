import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { RequireSession, SessionProvider } from './pages/auth/Session';
import Layout from './components/Layout';
import Studio from './pages/Studio';
import './studio.css';

const Auth = lazy(() => import('./pages/auth/AuthPage'));
const Datasets = lazy(() => import('./pages/datasets/DatasetsPage'));
const Exports = lazy(() => import('./pages/exports/ExportsPage'));
const Lab = lazy(() => import('./pages/synthesizer/SynthesizerPage'));
const Runs = lazy(() => import('./pages/workspace/RunsPage'));
const Reports = lazy(() => import('./pages/workspace/ReportsPage'));
const Recipes = lazy(() => import('./pages/workspace/RecipesPage'));
const Inspection = lazy(() => import('./pages/workspace/InspectionPage'));

const page = Page => <Suspense fallback={<p role="status">Opening workspace…</p>}><Page /></Suspense>;

export default function App() {
  return <BrowserRouter><SessionProvider><Routes><Route element={<Layout />}>
    <Route index element={<Studio />} />
    <Route path="auth" element={page(Auth)} />
    <Route element={<RequireSession />}>
      {Object.entries({ datasets:Datasets, inspection:Inspection, synthesizer:Lab, runs:Runs, reports:Reports, recipes:Recipes, exports:Exports }).map(([path, Page]) =>
        <Route key={path} path={path} element={page(Page)} />)}
    </Route>
    <Route path="*" element={<section className="session-status"><h1>Page not found</h1><Link to="/">Return to DataForge</Link></section>} />
  </Route></Routes></SessionProvider></BrowserRouter>;
}
