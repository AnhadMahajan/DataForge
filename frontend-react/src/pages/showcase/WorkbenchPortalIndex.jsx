import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Database, FileDown, FlaskConical, ShieldCheck } from 'lucide-react';

const PORTAL_ROUTES = [
  {
    num: '01',
    to: '/datasets',
    title: 'Datasets & Schema Profiler',
    spec: 'RFC-4180 · IQR Bounds · Need Score',
    preview: 'Ingest raw CSV/JSON payloads, inspect missingness, and preview 20-row slices.',
    icon: Database,
  },
  {
    num: '02',
    to: '/synthesizer',
    title: 'Synthesizer & TSTR Lab',
    spec: 'Copula · KDE · SMOTE-NC · 3D Manifold',
    preview: 'Generate synthetic records, audit KS & DCR privacy, and orbit 3D PCA clusters.',
    icon: FlaskConical,
  },
  {
    num: '03',
    to: '/exports',
    title: 'Multi-Format Exports & Audit',
    spec: 'CSV · Structured JSON · PostgreSQL DDL',
    preview: 'Stream RFC-4180 CSVs, DDL schemas, and inspect MongoDB compliance logs.',
    icon: FileDown,
  },
  {
    num: '04',
    to: '/auth',
    title: 'Account & RBAC Security',
    spec: 'JWT Bearer · Bcrypt · 1-Click Evaluator',
    preview: 'Authenticate in one click with seeded researcher or admin roles.',
    icon: ShieldCheck,
  },
];

export default function WorkbenchPortalIndex() {
  const [hoveredIdx, setHoveredIdx] = useState(1);

  return (
    <div className="portal-index-list">
      {PORTAL_ROUTES.map((item, idx) => {
        const Icon = item.icon;
        const isHovered = hoveredIdx === idx;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`portal-index-row ${isHovered ? 'hovered' : ''}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onFocus={() => setHoveredIdx(idx)}
          >
            {isHovered && (
              <motion.div
                layoutId="portalRowSweep"
                className="portal-row-highlight"
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              />
            )}

            <div className="portal-row-content">
              <div className="portal-row-left">
                <span className="mono portal-row-num">{item.num}</span>
                <Icon size={18} strokeWidth={1.5} color={isHovered ? '#10b981' : '#7a8296'} />
                <div>
                  <div className="portal-row-title">{item.title}</div>
                  <div className="portal-row-preview">{item.preview}</div>
                </div>
              </div>

              <div className="portal-row-right">
                <span className="mono portal-row-spec">{item.spec}</span>
                <span className="portal-row-arrow">
                  <ArrowUpRight size={18} strokeWidth={1.5} />
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

