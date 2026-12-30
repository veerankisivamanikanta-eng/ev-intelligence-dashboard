# EV Intelligence — Production Deployment Guide (Render + Vercel)

This guide covers deploying the **EV Intelligence** React/Vite frontend to **Vercel** and the **FastAPI + PostgreSQL** backend to **Render**.

> **Important Pre-Deploy Status Check:**
> - **Code & Auth:** All 8 backend modules are implemented and require valid Bearer JWT authentication (except `/`, `/health`, `/api/modules`, `/api/auth/register`, and `/api/auth/login`).
> - **Real ML Models:** As of this audit, no real Kaggle datasets have been downloaded locally, so `soc`, `soh`, and `rul` `.joblib` artifacts are **not trained yet** (prediction APIs honestly return `HTTP 503` instead of fake predictions).
> - **Secrets:** Never commit `.env`, `backend/.env`, `datasets/raw/*`, `datasets/processed/*`, `datasets/splits/*`, `*.joblib`, or `*.pkl` to GitHub.

---

## 1. Environment Variables Matrix

### Backend (`Render` Web Service)
| Variable | Required | Example / Production Value | Notes |
|---|---|---|---|
| `PYTHON_VERSION` | Yes | `3.11.9` | Matches tested local Python runtime |
| `ENVIRONMENT` | Yes | `production` | Enforces strong `JWT_SECRET_KEY` (>= 32 chars) |
| `DEBUG` | Yes | `false` | Disables debug behaviors |
| `ENABLE_DOCS` | Optional | `false` (or `true` for demo review) | Controls `/docs`, `/redoc`, `/openapi.json` |
| `DATABASE_URL` | Yes | Linked from Render Postgres | Auto-normalized (`postgres://` → `postgresql+psycopg2://`) |
| `JWT_SECRET_KEY` | Yes | Auto-generated (≥ 48 random bytes) | Server refuses to start in prod if weak/placeholder |
| `JWT_ALGORITHM` | Yes | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Yes | `60` | Token TTL in minutes |
| `CORS_ORIGINS` | Yes | `https://your-app.vercel.app` | Comma-separated exact origins (no trailing slash) |

### Frontend (`Vercel` Project Settings)
| Variable | Required | Example / Production Value | Notes |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes | `https://ev-intelligence-api.onrender.com` | No trailing slash; injected at build time |

---

## 2. Step-by-Step Deployment to Render (Backend + PostgreSQL)

1. Push the repository to GitHub (verify `.env` and `datasets/raw/` are excluded via `git status`!).
2. Sign in to [Render](https://dashboard.render.com) → **New** → **Blueprint**.
3. Connect your GitHub repository containing [render.yaml](file:///C:/ev-intelligence-dashboard/render.yaml).
4. Render provisions:
   - **Managed PostgreSQL:** `ev-intelligence-db` (`ev_intelligence_db`)
   - **Python Web Service:** `ev-intelligence-api` (`rootDir: backend`)
     - Build Command: `pip install --upgrade pip && pip install -r requirements.txt`
     - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
     - Health Check Path: `/health`
5. Wait until the web service is live and note its HTTPS URL (e.g. `https://ev-intelligence-api.onrender.com`).
6. Verify `GET https://ev-intelligence-api.onrender.com/health` returns `200 OK` with `"status": "healthy"` and `"database": {"engine": "postgresql", "status": "connected"}`.

---

## 3. Step-by-Step Deployment to Vercel (Frontend)

1. Sign in to [Vercel](https://vercel.com) → **Add New Project** → import the same GitHub repository.
2. Vercel auto-detects Vite using [vercel.json](file:///C:/ev-intelligence-dashboard/vercel.json):
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Under **Environment Variables**, add:
   - `VITE_API_BASE_URL` = `https://ev-intelligence-api.onrender.com` (your real Render backend URL, no trailing slash).
4. Click **Deploy** and copy your live Vercel URL (e.g. `https://ev-intelligence.vercel.app`).
5. **Update Render CORS:** Go back to Render → `ev-intelligence-api` → **Environment** → set `CORS_ORIGINS` to your exact Vercel URL (`https://ev-intelligence.vercel.app`), then redeploy/restart.

---

## 4. Database Initialization & Migrations

- On startup, FastAPI runs `init_db()` (`Base.metadata.create_all(bind=engine, checkfirst=True)`), safely creating missing tables without dropping or overwriting existing records:
  - `users`
  - `revoked_tokens`
  - `battery_readings`
  - `security_alerts`
- **Future Schema Changes:** Before altering columns on a live production database, adopt **Alembic** migrations (`alembic init alembic`, `alembic revision --autogenerate`, `alembic upgrade head`) rather than manual `DROP TABLE`.
- **Periodic Token Cleanup:** Call `cleanup_expired_revoked_tokens(db)` from `app/database.py` on a scheduled cron job to prune expired rows from `revoked_tokens` (never touches `users`).

---

## 5. Production Security Checklist

- [x] Argon2id password hashing (`argon2-cffi`)
- [x] Bearer JWT required on all protected APIs (`/api/auth/me`, `/api/auth/logout`, `/api/battery/*`, `/api/cybersecurity/*`, `/api/analytics/*`, `/api/predictions/*`, `/api/charging/*`, `/api/datasets/*`)
- [x] Persistent JWT revocation in PostgreSQL `revoked_tokens`
- [x] Server refuses startup in `ENVIRONMENT=production` with weak/placeholder `JWT_SECRET_KEY`
- [x] Strict CORS origins from environment variable (no wildcard `*` with credentials)
- [x] Security headers on both FastAPI and Vercel (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`)
- [x] `.env`, raw Kaggle datasets, and binary `.joblib`/`.pkl` artifacts excluded in `.gitignore`
- [x] Zero frontend password storage & zero demo auth credentials
- [ ] **Recommended before public traffic:** Add rate limiting (e.g. `slowapi`) on `/api/auth/login` and `/api/auth/register` and configure HTTPS custom domains.
- [ ] **Recommended before ML demo:** Download the 4 real Kaggle battery datasets, run `run_pipeline` + `model_trainer` locally, and upload verified `.joblib` artifacts to private object storage or a private Render disk.
