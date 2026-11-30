# DataForge Auth & RBAC Module (`frontend-react/src/pages/auth/`)

Obsidian HUD authentication, JWT session management, and Role-Based Access Control (RBAC) UI for the DataForge React frontend.

## Files & Components

| File | Responsibility |
| --- | --- |
| `AuthPage.jsx` | Top-level module container. Restores active JWT sessions via `GET /api/auth/me`, toggles between Sign In and Create Account tabs, displays the RBAC access matrix, and renders `ProfileCard` when authenticated. |
| `authService.js` | API helpers (`loginUser`, `registerUser`, `fetchCurrentUser`, `logoutUser`) wrapping `apiRequest`, `getAuthToken`, and `setAuthToken` from `../../api/client`. |
| `LoginForm.jsx` | Email/password sign-in form with inline client-side validation, loading state, error banner, password visibility toggle, and 1-click evaluator demo fill buttons (`admin@dataforge.ai` and `researcher@dataforge.ai`). |
| `SignupForm.jsx` | Account registration form with full name, email, password (with inline validation and `PasswordStrengthMeter`), and RBAC role selector with live `RoleBadge` preview. |
| `ProfileCard.jsx` | Authenticated operator overview displaying initials avatar, name, email, `RoleBadge`, JWT bearer session status & masked token fingerprint, granted RBAC capabilities, and Sign Out action. |
| `PasswordStrengthMeter.jsx` | 4-bar visual strength meter (`weak`, `fair`, `good`, `strong`) with accessible progressbar semantics and security policy hints. |
| `RoleBadge.jsx` | Color-coded RBAC role pills (`admin`, `researcher`, `data_scientist`, `user`) plus shared `ROLE_META` and `getRoleMeta` helpers. |
| `auth.css` | Dark Obsidian HUD styles consuming design tokens from `../../index.css`. |

## API Endpoints Used

- `POST /api/auth/login` — Authenticate and persist JWT token in `localStorage` (`dataforge_token`).
- `POST /api/auth/register` — Register a new user with RBAC role and persist JWT token.
- `GET /api/auth/me` — Hydrate the authenticated user profile using the stored Bearer token.

## Verification

Verified with `npm run build` inside `frontend-react/` with zero build errors.
