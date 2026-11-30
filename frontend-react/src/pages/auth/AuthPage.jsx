import { useEffect, useState } from 'react';
import { Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { getAuthToken } from '../../api/client';
import { fetchCurrentUser, logoutUser } from './authService';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ProfileCard from './ProfileCard';
import RoleBadge, { ROLE_META } from './RoleBadge';
import './auth.css';

const ROLE_ORDER = ['admin', 'researcher', 'data_scientist', 'user'];

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('login');
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getAuthToken()));
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!getAuthToken()) {
        setCheckingSession(false);
        return;
      }

      try {
        const currentUser = await fetchCurrentUser();
        if (active && currentUser) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          setUser(null);
          setStatusNotice('Previous session expired. Please sign in again.');
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthSuccess = (authenticatedUser) => {
    setStatusNotice('');
    if (authenticatedUser) {
      setUser(authenticatedUser);
      return;
    }

    setCheckingSession(true);
    fetchCurrentUser()
      .then((profile) => setUser(profile))
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setActiveTab('login');
    setStatusNotice('Signed out cleanly. JWT session token cleared.');
  };

  return (
    <div className="auth-page">
      <header className="auth-header">
        <span className="auth-eyebrow">[ MODULE 01 — AUTH &amp; RBAC ]</span>
        <h1 className="auth-title">Authentication &amp; Access Control</h1>
        <p className="auth-subtitle">
          JWT bearer authentication and role-based access control for DataForge synthesis pipelines,
          dataset profiling, and compliance audit trails.
        </p>
      </header>

      {checkingSession ? (
        <div className="auth-card auth-loading-state">
          <Loader2 size={24} color="#10b981" className="auth-spinner" />
          <span>Verifying JWT session against /api/auth/me...</span>
        </div>
      ) : user ? (
        <ProfileCard user={user} onLogout={handleLogout} />
      ) : (
        <div className="auth-grid">
          <section className="auth-card">
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('login');
                  setStatusNotice('');
                }}
              >
                <LogIn size={15} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'signup'}
                className={`auth-tab ${activeTab === 'signup' ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab('signup');
                  setStatusNotice('');
                }}
              >
                <UserPlus size={15} />
                <span>Create Account</span>
              </button>
            </div>

            {statusNotice && (
              <div className="auth-alert auth-alert-info" style={{ marginBottom: '1rem' }}>
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{statusNotice}</span>
              </div>
            )}

            {activeTab === 'login' ? (
              <LoginForm onSuccess={handleAuthSuccess} />
            ) : (
              <SignupForm onSuccess={handleAuthSuccess} />
            )}
          </section>

          <aside className="auth-card auth-info-panel">
            <div>
              <span className="auth-eyebrow">[ RBAC ACCESS MATRIX ]</span>
              <h2 className="auth-card-title" style={{ marginTop: '0.35rem' }}>
                Workspace Role Tiers
              </h2>
              <p className="auth-card-subtitle">
                Every JWT session carries an RBAC role claim enforced by the Express API.
              </p>
            </div>

            <div className="auth-role-list">
              {ROLE_ORDER.map((roleKey) => {
                const meta = ROLE_META[roleKey];
                return (
                  <div key={roleKey} className="auth-role-row">
                    <div>
                      <RoleBadge role={roleKey} />
                    </div>
                    <p className="auth-role-desc">{meta.description}</p>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
