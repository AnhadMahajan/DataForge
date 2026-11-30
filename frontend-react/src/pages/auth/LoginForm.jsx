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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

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

function validateLoginFields(email, password) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address (e.g. operator@dataforge.ai).';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return errors;
}

export default function LoginForm({ onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [fieldErrors, setFieldErrors] = useState({});

  const updateValidation = (nextEmail, nextPassword, nextTouched) => {
    const errors = validateLoginFields(nextEmail, nextPassword);
    setFieldErrors({
      email: nextTouched.email ? errors.email : '',
      password: nextTouched.password ? errors.password : '',
    });
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    if (touched.email) {
      updateValidation(value, password, touched);
    }
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (touched.password) {
      updateValidation(email, value, touched);
    }
  };

  const handleBlur = (field) => {
    const nextTouched = { ...touched, [field]: true };
    setTouched(nextTouched);
    updateValidation(email, password, nextTouched);
  };

  const handleFillDemo = (roleKey) => {
    const creds = DEMO_ACCOUNTS[roleKey];
    if (!creds) return;
    setEmail(creds.email);
    setPassword(creds.password);
    setError('');
    setFieldErrors({});
    setTouched({ email: false, password: false });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const allTouched = { email: true, password: true };
    setTouched(allTouched);
    const errors = validateLoginFields(email, password);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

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
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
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
            className={`auth-input has-icon ${fieldErrors.email ? 'auth-input-error' : ''}`}
            placeholder="operator@dataforge.ai"
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            onBlur={() => handleBlur('email')}
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            disabled={loading}
          />
        </div>
        {fieldErrors.email && (
          <span id="login-email-error" className="auth-field-error" role="alert">
            <AlertCircle size={13} />
            <span>{fieldErrors.email}</span>
          </span>
        )}
      </div>

      <div className="auth-field">
        <label className="auth-label" htmlFor="login-password">
          <span>Password</span>
          <span className="auth-label-hint">MIN {MIN_PASSWORD_LENGTH} CHARS</span>
        </label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <Lock size={15} />
          </span>
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            className={`auth-input has-icon has-action ${
              fieldErrors.password ? 'auth-input-error' : ''
            }`}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => handlePasswordChange(e.target.value)}
            onBlur={() => handleBlur('password')}
            autoComplete="current-password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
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
          <span id="login-password-error" className="auth-field-error" role="alert">
            <AlertCircle size={13} />
            <span>{fieldErrors.password}</span>
          </span>
        )}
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
