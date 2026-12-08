import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getAuthToken, setAuthToken } from '../../api/client';
import { fetchCurrentUser, logoutUser } from './authService';

const Session = createContext(null);
export const useSession = () => useContext(Session);

export function SessionProvider({ children }) {
  const [token, setToken] = useState(getAuthToken);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({});
  useEffect(() => {
    const sync = () => setToken(getAuthToken());
    window.addEventListener('storage', sync);
    window.addEventListener('dataforge:session', sync);
    sync();
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('dataforge:session', sync);
    };
  }, []);
  useEffect(() => {
    if (!token) return;
    let active = true;
    let timer;
    // Local expiry only controls when to lock the view. The API verifies the token.
    function watchExpiry() {
      try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const remaining = JSON.parse(atob(payload)).exp * 1000 - Date.now();
        if (!Number.isFinite(remaining)) return;
        if (remaining > 0) timer = window.setTimeout(watchExpiry, Math.min(remaining, 2147483647));
        else if (getAuthToken() === token) setAuthToken(null);
      } catch { /* Unreadable tokens are handled by /auth/me. */ }
    }
    watchExpiry();
    fetchCurrentUser().then(user => {
      if (active && getAuthToken() === token) setResult({ token, attempt, user });
    }).catch(() => {
      if (active && getAuthToken() === token) setResult({ token, attempt, error: true });
    });
    return () => { active = false; window.clearTimeout(timer); };
  }, [token, attempt]);
  const verified = token && result.token === token && result.attempt === attempt;
  const status = !token ? 'guest' : !verified ? 'checking' : result.user ? 'ready' : 'error';
  return <Session.Provider value={{ status, user: status === 'ready' ? result.user : null, retry: () => setAttempt(n => n + 1) }}>
    {children}
  </Session.Provider>;
}

export function SessionStatus() {
  const { status, retry } = useSession();
  return <section className="session-status" role="status">
    <p>{status === 'checking' ? 'Opening your workspace…' : 'Couldn’t reach your workspace. Check the connection and try again.'}</p>
    {status === 'error' && <div><button onClick={retry}>Try again</button><button onClick={logoutUser}>Sign out</button></div>}
  </section>;
}

export function RequireSession() {
  const { status, user } = useSession();
  const { pathname, search, hash } = useLocation();
  if (status === 'guest') return <Navigate replace to="/auth" state={{ returnTo: pathname + search + hash }} />;
  if (status !== 'ready') return <SessionStatus />;
  return <Outlet key={user._id} />;
}
