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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MIN_NAME_LENGTH = 2;

const ROLE_OPTIONS = [
  { value: 'researcher', label: 'Researcher — Experiments & TSTR Evaluation' },
  { value: 'data_scientist', label: 'Data Scientist — Copula / KDE / SMOTE-NC' },
  { value: 'user', label: 'User — Standard Workspace Access' },
  { value: 'admin', label: 'Admin — Full RBAC & Audit Governance' },
];

function validateSignupFields(name, email, password) {
  const errors = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < MIN_NAME_LENGTH) {
    errors.name = `Full name must be at least ${MIN_NAME_LENGTH} characters.`;
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address (e.g. researcher@dataforge.ai).';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return errors;
}

export default function SignupForm({ onSuccess }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('researcher');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({ name: false, email: false, password: false });
  const [fieldErrors, setFieldErrors] = useState({});

  const updateValidation = (nextName, nextEmail, nextPassword, nextTouched) => {
    const errors = validateSignupFields(nextName, nextEmail, nextPassword);
    setFieldErrors({
      name: nextTouched.name ? errors.name : '',
      email: nextTouched.email ? errors.email : '',
      password: nextTouched.password ? errors.password : '',
    });
  };

  const handleNameChange = (value) => {
    setName(value);
    if (touched.name) {
      updateValidation(value, email, password, touched);
    }
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    if (touched.email) {
      updateValidation(name, value, password, touched);
    }
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (touched.password) {
      updateValidation(name, email, value, touched);
    }
  };

  const handleBlur = (field) => {
    const nextTouched = { ...touched, [field]: true };
    setTouched(nextTouched);
    updateValidation(name, email, password, nextTouched);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const allTouched = { name: true, email: true, password: true };
    setTouched(allTouched);
    const errors = validateSignupFields(name, email, password);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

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
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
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
            className={`auth-input has-icon ${fieldErrors.name ? 'auth-input-error' : ''}`}
            placeholder="Dr. Ada Lovelace"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            onBlur={() => handleBlur('name')}
            maxLength={60}
            autoComplete="name"
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'signup-name-error' : undefined}
            disabled={loading}
          />
        </div>
        {fieldErrors.name && (
          <span id="signup-name-error" className="auth-field-error" role="alert">
            <AlertCircle size={13} />
            <span>{fieldErrors.name}</span>
          </span>
        )}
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
            className={`auth-input has-icon ${fieldErrors.email ? 'auth-input-error' : ''}`}
            placeholder="researcher@dataforge.ai"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            onBlur={() => handleBlur('email')}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
            disabled={loading}
          />
        </div>
        {fieldErrors.email && (
          <span id="signup-email-error" className="auth-field-error" role="alert">
            <AlertCircle size={13} />
            <span>{fieldErrors.email}</span>
          </span>
        )}
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="signup-password">
          <span>Password</span>
          <span className="auth-label-hint">MIN {MIN_PASSWORD_LENGTH} CHARS</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Lock size={15} />
          </span>
          <input
            id="signup-password"
            type={showPassword ? 'text' : 'password'}
            className={`auth-input has-icon has-action ${
              fieldErrors.password ? 'auth-input-error' : ''
            }`}
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => handlePasswordChange(e.target.value)}
            onBlur={() => handleBlur('password')}
            autoComplete="new-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'signup-password-error' : undefined}
            disabled={loading}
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
        {fieldErrors.password && (
          <span id="signup-password-error" className="auth-field-error" role="alert">
            <AlertCircle size={13} />
            <span>{fieldErrors.password}</span>
          </span>
        )}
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
