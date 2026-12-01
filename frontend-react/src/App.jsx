import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import AuthPage from './pages/auth/AuthPage';
import DatasetsPage from './pages/datasets/DatasetsPage';
import ExportsPage from './pages/exports/ExportsPage';
import SynthesizerPage from './pages/synthesizer/SynthesizerPage';

const ShowcasePage = lazy(() => import('./pages/showcase/ShowcasePage'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<div style={{ minHeight: '100vh', background: '#07080d' }} />}>
              <ShowcasePage />
            </Suspense>
          }
        />
        <Route element={<Layout />}>
          <Route path="auth" element={<AuthPage />} />
          <Route path="datasets" element={<DatasetsPage />} />
          <Route path="exports" element={<ExportsPage />} />
          <Route path="synthesizer" element={<SynthesizerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
