import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import AuthPage from './pages/auth/AuthPage';
import DatasetsPage from './pages/datasets/DatasetsPage';
import ExportsPage from './pages/exports/ExportsPage';
import SynthesizerPage from './pages/synthesizer/SynthesizerPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="auth" element={<AuthPage />} />
          <Route path="datasets" element={<DatasetsPage />} />
          <Route path="exports" element={<ExportsPage />} />
          <Route path="synthesizer" element={<SynthesizerPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
