import { lazy, Suspense, useEffect, useState } from 'react';
import { Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { getAuthToken } from '../../api/client';
import { fetchCurrentUser, logoutUser } from './authService';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ProfileCard from './ProfileCard';
import './auth.css';

const AuthSpecimenStage = lazy(() => import('../../components/AuthSpecimenStage'));

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('login');
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getAuthToken()));
  const [statusNotice, setStatusNotice] = useState('');
  const [isInteracting, setIsInteracting] = useState(false);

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
    setStatusNotice('Signed out cleanly. Session token cleared.');
  };

  return (
    <div className="auth-page">
      <header className="auth-header">
        <span className="auth-eyebrow">Workspace access · Single account</span>
        <h1 className="auth-title">
          {user ? (
            <>
              Inside your <em>studio.</em>
            </>
          ) : activeTab === 'login' ? (
            <>
              Step into the <em>bench.</em>
            </>
          ) : (
            <>
              Open a fresh <em>bench.</em>
            </>
          )}
        </h1>
        <p className="auth-subtitle">
          {user
            ? 'Your datasets, synthesis experiments, holdout evaluations, and export logs are unlocked for this session.'
            : 'One unified account unlocks your personal dataset library, generative manifold lab, holdout benchmarks, and PostgreSQL exports.'}
        </p>
      </header>

      <div className="auth-studio-grid">
        <div className="auth-stage-col">
          <Suspense
            fallback={
              <div className="auth-specimen-card auth-specimen-skeleton">
                <img
                  src="/specimens/holdout.svg"
                  alt="Holdout specimen"
                  className="auth-specimen-poster"
                />
              </div>
            }
          >
            <AuthSpecimenStage activeTab={activeTab} isInteracting={isInteracting} />
          </Suspense>

          <aside className="auth-bench-note" aria-label="Included workspace capabilities">
            <div className="auth-bench-note-head">
              <span>Included in every account</span>
              <span>Unified access</span>
            </div>
            <dl className="auth-bench-list">
              <div>
                <dt>01 / Library</dt>
                <dd>Upload CSV or JSON tables, compute empirical IQR bounds, or import the 280-row Customer Churn sample.</dd>
              </div>
              <div>
                <dt>02 / Lab</dt>
                <dd>Run Gaussian Copula, Multivariate KDE, SMOTE-NC, or Gaussian Jitter with 3D manifold inspection and KNN holdout checks.</dd>
              </div>
              <div>
                <dt>03 / Desk</dt>
                <dd>Download RFC-4180 CSV, structured JSON, or PostgreSQL scripts backed by a live compliance audit trail.</dd>
              </div>
            </dl>
          </aside>
        </div>

        <div
          className="auth-form-col"
          onFocusCapture={() => setIsInteracting(true)}
          onBlurCapture={() => setIsInteracting(false)}
        >
          {checkingSession ? (
            <div className="auth-card auth-portal-card auth-loading-state">
              <Loader2 size={24} color="#d6f885" className="auth-spinner" />
              <span>Restoring studio session…</span>
            </div>
          ) : user ? (
            <ProfileCard user={user} onLogout={handleLogout} />
          ) : (
            <section className="auth-card auth-portal-card">
              <div className="auth-portal-head">
                <span className="auth-portal-kicker">
                  {activeTab === 'login' ? 'PLATE 01 · SIGN IN' : 'PLATE 02 · REGISTER'}
                </span>
                <h2 className="auth-portal-heading">
                  {activeTab === 'login' ? 'Sign in to DataForge' : 'Create your studio account'}
                </h2>
              </div>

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
                <LoginForm
                  onSuccess={handleAuthSuccess}
                  onSwitchToSignup={() => {
                    setActiveTab('signup');
                    setStatusNotice('');
                  }}
                />
              ) : (
                <SignupForm
                  onSuccess={handleAuthSuccess}
                  onSwitchToLogin={() => {
                    setActiveTab('login');
                    setStatusNotice('');
                  }}
                />
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
