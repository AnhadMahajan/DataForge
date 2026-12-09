import { newPasswordError } from './passwordPolicy';

export default function PasswordStrengthMeter({ password }) {
  const issue = newPasswordError(password);
  return <p className="access-password-hint" aria-live="polite">
    {!password ? 'Use at least 10 characters.' : issue || 'Password meets the length requirements.'}
  </p>;
}
