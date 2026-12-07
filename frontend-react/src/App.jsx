import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Studio from './pages/Studio';
import './studio.css';

const Auth = lazy(() => import('./pages/auth/AuthPage'));
const Datasets = lazy(() => import('./pages/datasets/DatasetsPage'));
const Exports = lazy(() => import('./pages/exports/ExportsPage'));
const Lab = lazy(() => import('./pages/synthesizer/SynthesizerPage'));

export default function App() {
  return <BrowserRouter><Routes><Route element={<Layout />}>
    <Route index element={<Studio />} />
    {Object.entries({auth:Auth, datasets:Datasets, synthesizer:Lab, exports:Exports}).map(([path, Page]) =>
      <Route key={path} path={path} element={<Suspense fallback={<p role="status">Opening workspace…</p>}><Page /></Suspense>} />)}
  </Route></Routes></BrowserRouter>;
}
