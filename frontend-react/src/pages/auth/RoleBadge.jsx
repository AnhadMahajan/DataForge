export const ROLE_META = {
  admin: {
    key: 'admin',
    label: 'Admin',
    className: 'role-badge-admin',
    description: 'Full platform governance, RBAC administration, and audit visibility.',
    permissions: [
      'Full System Access',
      'RBAC Policy Control',
      'Compliance Audit Logs',
      'All Datasets & Exports',
    ],
  },
  researcher: {
    key: 'researcher',
    label: 'Researcher',
    className: 'role-badge-researcher',
    description: 'Run synthetic data experiments, TSTR benchmarks, and statistical evaluations.',
    permissions: [
      'Dataset Profiling',
      'Synthesizer Lab',
      'TSTR Benchmarks',
      'Artifact Exports',
    ],
  },
  data_scientist: {
    key: 'data_scientist',
    label: 'Data Scientist',
    className: 'role-badge-data_scientist',
    description: 'Configure Copula/KDE/SMOTE-NC pipelines and validate fidelity metrics.',
    permissions: [
      'Advanced Pipelines',
      'Fidelity Audits',
      'Batch Ingestion',
      'CSV / JSON / SQL Exports',
    ],
  },
  user: {
    key: 'user',
    label: 'User',
    className: 'role-badge-user',
    description: 'Standard workspace access for uploading datasets and reviewing profiles.',
    permissions: [
      'Workspace Access',
      'Dataset Upload',
      'Standard Exports',
      'Profile Management',
    ],
  },
};

export function getRoleMeta(role) {
  const normalized = typeof role === 'string' ? role.toLowerCase().trim() : 'user';
  return ROLE_META[normalized] || ROLE_META.user;
}

export default function RoleBadge({ role = 'user', showDot = true, className = '' }) {
  const meta = getRoleMeta(role);

  return (
    <span
      className={`role-badge ${meta.className} ${className}`.trim()}
      title={meta.description}
      data-role={meta.key}
    >
      {showDot && <span className="role-badge-dot" aria-hidden="true" />}
      <span>{meta.label}</span>
    </span>
  );
}
