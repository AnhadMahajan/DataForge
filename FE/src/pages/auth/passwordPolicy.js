export function newPasswordError(value) {
  if (value.length < 10) return 'Use at least 10 characters.';
  if (new TextEncoder().encode(value).length > 72) return 'Use a password of at most 72 UTF-8 bytes.';
  return '';
}
