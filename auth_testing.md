# Auth testing
Custom JWT auth. Admin login: POST /api/auth/login {email,password} -> access_token (Bearer). Staff login: POST /api/auth/staff-login {pin}.
Credentials: /app/memory/test_credentials.md (admin@eurasia.com / admin123, staff PIN 1234).
Admin-only: /api/admin-users*, /api/staff* (staff token gets 403).
Never modify the seeded admin's password or PIN 1234; use throwaway accounts and remove them after.
