import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSession, SessionStatus } from './Session';
import { logoutUser } from './authService';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import ProfileCard from './ProfileCard';
import './auth.css';

const workspacePaths = new Set(['/datasets','/inspection','/synthesizer','/exports','/runs','/reports','/recipes']);

function returnDestination(value) {
  if (typeof value === 'string') {
    const path = value.split(/[?#]/)[0];
    if (workspacePaths.has(path)) return value;
  }
  return '/synthesizer';
}

export default function AuthPage() {
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const { status, user } = useSession();
  const { state } = useLocation();
  const navigate = useNavigate();
  const enter = () => navigate(returnDestination(state?.returnTo), { replace: true });
  if (status === 'checking' || status === 'error') return <SessionStatus/>;
  return <div className="access-spread">
    <aside className="access-art" aria-hidden="true">
      <img src="/instruments/access.webp" alt="" width="800" height="800" />
    </aside>
    <section className="access-panel">
      <h1>{user ? 'Your account' : creating ? 'Create an account' : 'Welcome back'}</h1>
      {user && notice && <p role="status">{notice}</p>}
      {user ? <ProfileCard user={user} onUpdated={() => setNotice('Password updated.')} onLogout={() => { setNotice(''); logoutUser(); }}/> : <>
        <p className="access-intro">{creating ? 'Build your dataset library and run your first synthesis experiment.' : 'Sign in to open your datasets, runs, and reports.'}</p>
        {creating
          ? <SignupForm onSuccess={enter} onSwitchToLogin={() => setCreating(false)}/>
          : <LoginForm onSuccess={enter} onSwitchToSignup={() => setCreating(true)}/>}
      </>}
    </section>
  </div>;
}
