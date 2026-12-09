export function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32 || secret.includes('dataforge_super_secure') || secret.includes('change_me')) {
    throw new Error('Set JWT_SECRET to a unique random secret of at least 32 characters');
  }
  return secret;
}

// These identities shipped with public passwords. Existing sessions must also be rejected.
export function isRetiredDemoUser(user) {
  return ['admin@dataforge.ai', 'researcher@dataforge.ai'].includes(user?.email?.trim().toLowerCase());
}

export function validateNewPassword(value) {
  if (typeof value !== 'string' || value.length < 10 || Buffer.byteLength(value, 'utf8') > 72) {
    throw Object.assign(new Error('Use at least 10 characters and at most 72 UTF-8 bytes for your password'), { status: 400 });
  }
}
