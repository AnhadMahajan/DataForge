import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Database,
  FileDown,
  FlaskConical,
  KeyRound,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { getAuthToken } from '../../api/client';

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

  return (
    <div className="auth-card auth-portal-card auth-card-accent profile-card">
      <div className="profile-header">
        <div className="profile-identity">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(user?.name, user?.email)}
          </div>
          <div>
            <span className="auth-portal-kicker">VERIFIED SESSION</span>
            <h2 className="profile-name">{user?.name || 'DataForge Account'}</h2>
            <p className="profile-email">{user?.email || 'No email on record'}</p>
          </div>
        </div>
        <span className={`profile-status-pill ${hasActiveJwt ? 'is-live' : ''}`}>
          <span className="auth-specimen-pulse" aria-hidden="true" />
          {hasActiveJwt ? 'Authenticated' : 'Token missing'}
        </span>
      </div>

      <div className="profile-meta-grid">
        <div className="profile-meta-item">
          <span className="profile-meta-label">Session State</span>
          <span className={`profile-meta-value ${hasActiveJwt ? 'profile-session-active' : ''}`}>
            <CheckCircle2 size={15} />
            <span>{hasActiveJwt ? 'ACTIVE — JWT VERIFIED' : 'TOKEN MISSING'}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Bearer Token Fingerprint</span>
          <span className="profile-meta-value">
            <KeyRound size={15} color="#ffad76" />
            <span>{maskToken(token)}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Account ID</span>
          <span className="profile-meta-value">
            <ShieldCheck size={15} color="#d6f885" />
            <span>{user?._id || user?.id || 'SESSION-ID'}</span>
          </span>
        </div>

        <div className="profile-meta-item">
          <span className="profile-meta-label">Member Since</span>
          <span className="profile-meta-value">
            <Calendar size={15} color="#c2cbba" />
            <span>{formatDate(user?.createdAt)}</span>
          </span>
        </div>
      </div>

      <div className="profile-launch-block">
        <span className="profile-meta-label">Jump into the studio</span>
        <div className="profile-launch-grid">
          <Link to="/datasets" className="profile-launch-tile">
            <Database size={16} />
            <span>Datasets</span>
            <ArrowUpRight size={14} />
          </Link>
          <Link to="/synthesizer" className="profile-launch-tile">
            <FlaskConical size={16} />
            <span>Synthesis Lab</span>
            <ArrowUpRight size={14} />
          </Link>
          <Link to="/exports" className="profile-launch-tile">
            <FileDown size={16} />
            <span>Exports</span>
            <ArrowUpRight size={14} />
          </Link>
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
