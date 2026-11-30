import { Calendar, CheckCircle2, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { getAuthToken } from '../../api/client';
import RoleBadge, { getRoleMeta } from './RoleBadge';

function getInitials(name, email) {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email || 'DF').slice(0, 2).toUpperCase();
}

function maskToken(token) {
  if (!token) return 'No token stored';
  if (token.length <= 16) return `${token.slice(0, 4)}••••`;
  return `${token.slice(0, 8)}••••${token.slice(-6)}`;
}

function formatDate(isoDate) {
  if (!isoDate) return 'Active Session';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Active Session';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ProfileCard({ user, onLogout }) {
  const token = getAuthToken();
  const hasActiveJwt = Boolean(token);
  const roleMeta = getRoleMeta(user?.role);

  return (
    <div className="auth-card auth-card-accent profile-card">
      <div className="profile-header">
        <div className="profile-identity">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(user?.name, user?.email)}
          </div>
          <div>
            <h2 className="profile-name">{user?.name || 'Authenticated Operator'}</h2>
            <p className="profile-email">{user?.email || 'No email on record'}</p>
          </div>
        </div>
        <RoleBadge role={user?.role} />
      </div>

      <div className="profile-meta-grid">
        <div className="profile-meta-item">
          <span className="profile-meta-label">JWT Session Status</span>
          <span className={`profile-meta-value ${hasActiveJwt ? 'profile-session-active' : ''}`}>
            <CheckCircle2 size={15} />
            <span>{hasActiveJwt ? 'ACTIVE — VERIFIED' : 'TOKEN MISSING'}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Bearer Token Fingerprint</span>
          <span className="profile-meta-value">
            <KeyRound size={15} color="#06b6d4" />
            <span>{maskToken(token)}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Operator ID</span>
          <span className="profile-meta-value">
            <ShieldCheck size={15} color="#6366f1" />
            <span>{user?._id || user?.id || 'SESSION-ID'}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Account Created</span>
          <span className="profile-meta-value">
            <Calendar size={15} color="#94a3b8" />
            <span>{formatDate(user?.createdAt)}</span>
          </span>
        </div>
      </div>

      <div className="profile-permissions">
        <span className="profile-meta-label">Granted RBAC Capabilities ({roleMeta.label})</span>
        <div className="profile-perm-list">
          {roleMeta.permissions.map((perm) => (
            <span key={perm} className="profile-perm-chip">
              {perm}
            </span>
          ))}
        </div>
      </div>

      <div className="profile-actions">
        <button
          type="button"
          className="auth-btn auth-btn-danger"
          onClick={onLogout}
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
