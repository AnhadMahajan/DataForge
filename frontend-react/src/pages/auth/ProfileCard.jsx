import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { changePassword } from './authService';
import { newPasswordError } from './passwordPolicy';

export default function ProfileCard({ user, onLogout, onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function update(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const current = fields.get('currentPassword');
    const next = fields.get('newPassword');
    const issue = newPasswordError(next);
    if (issue) { setError(issue); return; }
    setBusy(true);
    setError('');
    try {
      await changePassword(current, next);
      setEditing(false);
      onUpdated();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <>
    <dl className="access-identity">
      <div><dt>Name</dt><dd>{user.name}</dd></div>
      <div><dt>Email</dt><dd>{user.email}</dd></div>
    </dl>
    <Link className="access-enter" to="/synthesizer">Open Synthesizer <ArrowUpRight size={16}/></Link>
    <div className="access-actions">
      <button type="button" disabled={busy} aria-expanded={editing} onClick={() => {setEditing(!editing); setError('');}}>
        {editing ? 'Cancel password change' : 'Change password'}
      </button>
      <button type="button" disabled={busy} onClick={onLogout}>Sign out</button>
    </div>
    {editing && <form className="auth-form" onSubmit={update}>
      <label className="access-field">Current password<input className="auth-input" name="currentPassword" type="password" autoComplete="current-password" required/></label>
      <label className="access-field">New password<input className="auth-input" name="newPassword" type="password" autoComplete="new-password" required minLength={10}/></label>
      <p className="access-password-hint">Use at least 10 characters.</p>
      {error && <p className="auth-alert auth-alert-error" role="alert">{error}</p>}
      <button className="auth-btn auth-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
    </form>}
  </>;
}
