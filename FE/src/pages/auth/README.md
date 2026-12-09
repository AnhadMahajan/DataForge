# Workspace authentication

The landing page and account page are public. The dataset library, synthesis lab, runs, reports, and exports share the route guard in `Session.jsx`. The API independently verifies each protected request and enforces resource ownership.

The client sends its stored bearer token to `GET /api/auth/me` before rendering a protected workspace. A rejected token returns the user to sign-in. Connection failures expose a retry action and retain the token. Signing in returns to the original internal workspace URL, including its query parameters.

Registration and password changes require a minimum of ten characters and a maximum of 72 UTF-8 bytes. The sign-in form accepts existing passwords. Password changes store the replacement token. Signing out clears the browser session and updates other open tabs.
