import { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import { registerUser } from './authService';
import PasswordStrengthMeter from './PasswordStrengthMeter';
import RoleBadge from './RoleBadge';

const ROLE_OPTIONS = [
  { value: 'researcher', label: 'Researcher — Experiments & TSTR Evaluation' },
  { value: 'data_scientist', label: 'Data Scientist — Copula / KDE / SMOTE-NC' },
  { value: 'user', label: 'User — Standard Workspace Access' },
  { value: 'admin', label: 'Admin — Full RBAC & Audit Governance' },
];

export default function SignupForm({ onSuccess }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('researcher');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await registerUser({
        name,
        email,
        password,
        role,
      });

      if (onSuccess) {
        onSuccess(data?.user, data?.token);
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please verify your details and try again.');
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
        <label className="auth-label" htmlFor="signup-name">
          <span>Full Name</span>
          <span className="auth-label-hint">MAX 60 CHARS</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <User size={15} />
          </span>
          <input
            id="signup-name"
            type="text"
            className="auth-input has-icon"
            placeholder="Dr. Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoComplete="name"
            disabled={loading}
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="signup-email">
          <span>Email Address</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Mail size={15} />
          </span>
          <input
            id="signup-email"
            type="email"
            className="auth-input has-icon"
            placeholder="researcher@dataforge.ai"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={loading}
            required
          />
        </div>
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="signup-password">
          <span>Password</span>
          <span className="auth-label-hint">MIN 6 CHARS</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Lock size={15} />
          </span>
          <input
            id="signup-password"
            type={showPassword ? 'text' : 'password'}
            className="auth-input has-icon has-action"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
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
        <PasswordStrengthMeter password={password} />
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="signup-role">
          <span>RBAC Role</span>
          <RoleBadge role={role} />
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Shield size={15} />
          </span>
          <select
            id="signup-role"
            className="auth-select has-icon"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            disabled={loading}
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" className="auth-btn auth-btn-primary" disabled={loading}>
        {loading ? (
          <>
            <Loader2 size={16} className="auth-spinner" />
            <span>Creating Account...</span>
          </>
        ) : (
          <>
            <UserPlus size={16} />
            <span>Create DataForge Account</span>
          </>
        )}
      </button>
    </form>
  );
}
