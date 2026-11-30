import { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { loginUser } from './authService';

const DEMO_ACCOUNTS = {
  admin: {
    email: 'admin@dataforge.ai',
    password: 'Admin123!',
  },
  researcher: {
    email: 'researcher@dataforge.ai',
    password: 'Researcher123!',
  },
};

export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFillDemo = (roleKey) => {
    const creds = DEMO_ACCOUNTS[roleKey];
    if (!creds) return;
    setEmail(creds.email);
    setPassword(creds.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await loginUser(email, password);
      if (onSuccess) {
        onSuccess(data?.user, data?.token);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {error && (
        <div className="auth-alert auth-alert-error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{error}</span>
        </div>
      )}

      <div className="auth-field">
        <label className="auth-label" htmlFor="login-email">
          <span>Email Address</span>
          <span className="auth-label-hint">JWT IDENTITY</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Mail size={15} />
          </span>
          <input
            id="login-email"
            type="email"
            className="auth-input has-icon"
            placeholder="operator@dataforge.ai"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={loading}
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="login-password">
          <span>Password</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Lock size={15} />
          </span>
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className="auth-input has-icon has-action"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={loading}
            required
          />
          <button
            type="button"
            className="auth-toggle-password"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            disabled={loading}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </div>

      <button type="submit" className="auth-btn auth-btn-primary" disabled={loading}>
        {loading ? (
          <>
            <Loader2 size={16} className="auth-spinner" />
            <span>Authenticating...</span>
          </>
        ) : (
          <>
            <LogIn size={16} />
            <span>Sign In to Workspace</span>
          </>
        )}
      </button>

      <div className="auth-demo-section">
        <span className="auth-demo-label">[ 1-Click Evaluator Demo Credentials ]</span>
        <div className="auth-demo-grid">
          <button
            type="button"
            className="auth-btn auth-btn-demo"
            onClick={() => handleFillDemo('admin')}
            disabled={loading}
          >
            <ShieldCheck size={15} color="#fb7185" />
            <span>Fill Admin</span>
          </button>
          <button
            type="button"
            className="auth-btn auth-btn-demo"
            onClick={() => handleFillDemo('researcher')}
            disabled={loading}
          >
            <FlaskConical size={15} color="#22d3ee" />
            <span>Fill Researcher</span>
          </button>
        </div>
      </div>
    </form>
  );
}
