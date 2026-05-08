# StayEase Startup Guide

## Environment Setup

This project uses separate `.env` files for **server** and **client**. Never commit `.env` files (they contain secrets); use `.env.example` as a template.

### Quick Start

#### 1. Server Setup

```bash
cd stayease/server
cp .env.example .env
# Edit .env and fill in your actual values (MongoDB URI, secrets, API keys, etc.)
npm install
npm run dev
```

The server will start on **port 5000** (or the next available port if 5000 is in use, thanks to `AUTO_PORT_FALLBACK=true`).

#### 2. Client Setup (in a new terminal)

```bash
cd stayease/client
cp .env.example .env
# Edit .env if your backend runs on a non-standard port
npm install
npm run dev
```

The client will start on **port 5173**.

---

## Environment Variables

### Server (`server/.env`)

| Variable                            | Description                         | Example                           |
| ----------------------------------- | ----------------------------------- | --------------------------------- |
| `PORT`                              | Server port (default: 5000)         | `5000`                            |
| `MONGO_URI`                         | MongoDB connection string           | `mongodb+srv://...`               |
| `JWT_SECRET`                        | Secret for JWT signing              | `your_secret`                     |
| `JWT_REFRESH_SECRET`                | Secret for refresh tokens           | `your_refresh_secret`             |
| `CLIENT_URL`                        | Frontend URL (for CORS)             | `http://localhost:5173`           |
| `NODE_ENV`                          | Environment mode                    | `development` or `production`     |
| `CLOUDINARY_*`                      | Cloudinary image upload credentials | (optional)                        |
| `RESEND_API_KEY`                    | Resend API key for emails           | (optional)                        |
| `FROM_EMAIL`                        | Verified sender email for Resend    | `onboarding@resend.dev`           |
| `FIREBASE_SERVICE_ACCOUNT_KEY_PATH` | Firebase Admin service account path | `./firebase-service-account.json` |
| `FIREBASE_SERVICE_ACCOUNT_JSON`     | Firebase Admin service account JSON | (optional alternative)            |
| `AUTO_PORT_FALLBACK`                | Auto-increment port if occupied     | `true`                            |

### Client (`client/.env`)

| Variable       | Description          | Example                     |
| -------------- | -------------------- | --------------------------- |
| `VITE_API_URL` | Backend API endpoint | `http://localhost:5000/api` |

---

## File Structure

```
stayease/
├── .env.example          # DO NOT USE — leftover template (ignore)
├── .gitignore            # Specifies .env is ignored, .env.example is tracked
├── server/
│   ├── .env              # [SECRET] Actual env vars (git ignored)
│   ├── .env.example      # Template for new developers (git tracked)
│   └── ...
├── client/
│   ├── .env              # [SECRET] Actual env vars (git ignored)
│   ├── .env.example      # Template for new developers (git tracked)
│   └── ...
```

---

## Why Both `.env` and `.env.example`?

- **`.env`** (git ignored): Contains your actual secrets (passwords, API keys, DB URIs). Never commit this.
- **`.env.example`** (git tracked): Template showing what env vars are needed. New developers copy this to `.env` and fill in their values.

This ensures the repo is safe (no secrets in git) while being easy to set up.

---

## Testing the Setup

### Test Server Health

```bash
curl http://localhost:5000/api/auth/me
# Expected: 401 Unauthorized (no token)
```

### Test OTP Sending (Firebase phone auth + backend verification)

```bash
curl -X POST http://localhost:5000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"9999999999"}'
# OTP flow is handled by Firebase Auth on client; backend verifies idToken on /api/auth/verify-otp
```

### Test Client

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Troubleshooting

### Port Already in Use

If the server fails to start on 5000:

- **Option A**: Set `AUTO_PORT_FALLBACK=true` in `server/.env` (already set by default)
- **Option B**: Change `PORT` in `server/.env` to an available port (e.g., `5001`)

### Missing Environment Variables

If you see `"MONGO_URI is not defined"`:

1. Ensure `server/.env` exists (not just `.env.example`)
2. Check that `MONGO_URI` is filled in with a real value

### Client Can't Connect to Server

If the client errors on API calls, update `VITE_API_URL` in `client/.env` to match your server URL (e.g., `http://localhost:5001/api` if server runs on 5001).

---

## Next Steps

1. Follow the **Quick Start** section above.
2. Set required env vars in `server/.env` and `client/.env`.
3. Run `npm install` in both directories.
4. Start both dev servers in separate terminals.
5. Access the client at [http://localhost:5173](http://localhost:5173).
