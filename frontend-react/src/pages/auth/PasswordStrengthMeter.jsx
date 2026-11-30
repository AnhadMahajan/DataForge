const STRENGTH_LEVELS = [
  { key: 'idle', label: 'No password', hint: 'Use 6+ characters with mixed case, numbers & symbols' },
  { key: 'weak', label: 'Weak', hint: 'Too short or simple — add uppercase, numbers & symbols' },
  { key: 'fair', label: 'Fair', hint: 'Add numbers or symbols to strengthen credentials' },
  { key: 'good', label: 'Good', hint: 'Strong baseline — add a special symbol for maximum score' },
  { key: 'strong', label: 'Strong', hint: 'Meets Obsidian security standard' },
];

export function evaluatePasswordStrength(password = '') {
  if (!password) {
    return { score: 0, ...STRENGTH_LEVELS[0] };
  }

  if (password.length < 6) {
    return { score: 1, ...STRENGTH_LEVELS[1] };
  }

  let score = 1;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (hasLower && hasUpper) score += 1;
  if (hasDigit) score += 1;
  if (hasSymbol || password.length >= 12) score += 1;

  const clampedScore = Math.min(4, Math.max(1, score));
  return { score: clampedScore, ...STRENGTH_LEVELS[clampedScore] };
}

export default function PasswordStrengthMeter({ password = '' }) {
  const { score, key, label, hint } = evaluatePasswordStrength(password);

  return (
    <div
      className="strength-meter"
      role="progressbar"
      aria-label="Password strength"
      aria-valuemin={0}
      aria-valuemax={4}
      aria-valuenow={score}
      aria-valuetext={label}
    >
      <div className="strength-bars">
        {[1, 2, 3, 4].map((barIndex) => (
          <div
            key={barIndex}
            className={`strength-bar ${score >= barIndex ? `active ${key}` : ''}`}
          />
        ))}
      </div>

      <div className="strength-meta">
        <span className={`strength-label ${key}`}>{label}</span>
        <span className="strength-hint">{hint}</span>
      </div>
    </div>
  );
}
