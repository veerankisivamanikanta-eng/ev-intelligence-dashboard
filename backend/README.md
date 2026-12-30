# EV Intelligence — Backend API Foundation

Backend service for **EV Intelligence: AI-Powered Smart EV Battery Management and Cybersecurity Monitoring System**, built with **FastAPI**, **PostgreSQL**, **SQLAlchemy 2.0**, **Pydantic**, **Argon2id**, and **JWT** authentication.

> **Current Stage:** Backend foundation and real authentication endpoints. Machine-learning models and real Kaggle datasets are **not** trained or served yet; planned module routes explicitly return `HTTP 501 Not Implemented` with no fake predictions.

---

## 1. Architecture Overview

```text
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI entry point, CORS, lifespan, /health, error handlers
│   ├── config.py                # Environment-driven settings (Pydantic Settings)
│   ├── database.py              # SQLAlchemy PostgreSQL engine, SessionLocal, get_db, health check
│   ├── core/
│   │   ├── __init__.py
│   │   └── security.py          # Argon2id password hashing, PyJWT tokens, revocation guard
│   ├── models/
│   │   ├── __init__.py
│   │   └── user.py              # `users` and `revoked_tokens` ORM tables
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── user.py              # Strict Pydantic request/response schemas (never expose hashes)
│   ├── services/
│   │   ├── __init__.py
│   │   └── auth_service.py      # Register, login, duplicate checks, persistent logout revocation
│   └── routes/
│       ├── __init__.py
│       ├── auth.py              # /api/auth/register, /login, /me, /logout
│       └── future_modules.py    # HTTP 501 architectural placeholders for 8 upcoming modules
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## 2. Required Software

- **Python 3.11** (verified on this machine: `Python 3.11.9`)
- **PostgreSQL 15+** (required for live database persistence)
  - Download installer for Windows: https://www.postgresql.org/download/windows/
  - During installation, keep the default port `5432` and note the password you set for the `postgres` user.
  - Also install **pgAdmin 4** and **Command Line Tools** (`psql`), which are included in the installer.

---

## 3. Python Virtual Environment Setup (Windows PowerShell)

```powershell
cd C:\ev-intelligence-dashboard\backend

# Create virtual environment with Python 3.11 (if not already created)
py -3.11 -m venv .venv

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# If PowerShell blocks script execution, run once for your current session:
# Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# Install dependencies
python -m pip install --upgrade pip
pip install -r requirements.txt
```

---

## 4. PostgreSQL Database Creation (Windows PowerShell)

After installing PostgreSQL and confirming the Windows service (`postgresql-x64-*`) is running:

```powershell
# Check PostgreSQL service status
Get-Service -Name "*postgres*"

# Connect using psql (replace path if your version differs)
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres
```

Inside the `psql` prompt, create the database:

```sql
CREATE DATABASE ev_intelligence_db;
\l
\q
```

Tables (`users` and `revoked_tokens`) are automatically created by SQLAlchemy (`Base.metadata.create_all`) when the FastAPI server starts and connects to PostgreSQL.

---

## 5. Environment Variable Configuration

Copy `.env.example` to `.env`:

```powershell
cd C:\ev-intelligence-dashboard\backend
Copy-Item .env.example .env
```

Generate a strong random JWT secret key:

```powershell
.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
```

Edit `backend\.env` and fill in your real values:

```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=ev_intelligence_db
DB_USER=postgres
DB_PASSWORD=YOUR_REAL_POSTGRES_PASSWORD

JWT_SECRET_KEY=PASTE_YOUR_GENERATED_SECRET_HERE
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173
```

> Never commit `backend\.env` to Git. It is already listed in `backend\.gitignore`.

---

## 6. Run the FastAPI Server

```powershell
cd C:\ev-intelligence-dashboard\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive documentation:
- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc
- **Health Check:** http://127.0.0.1:8000/health

---

## 7. API Endpoints Summary

### Implemented Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| `GET` | `/health` | No | Real server & PostgreSQL connectivity check (`200` when connected, `503` when DB offline) |
| `POST` | `/api/auth/register` | No | Create user in PostgreSQL (`full_name` or `fullName`, `email`, `password` min 8 chars) with Argon2id hashing |
| `POST` | `/api/auth/login` | No | Verify credentials and issue signed JWT (`access_token`, `expires_in`, public `user`) |
| `GET` | `/api/auth/me` | Bearer JWT | Return authenticated user profile (never exposes password or hash) |
| `POST` | `/api/auth/logout` | Bearer JWT | Persist token `jti` in `revoked_tokens` table so token cannot be reused |
| `GET` | `/api/modules` | No | Lists implemented and planned module prefixes |

### Planned Future Module Prefixes (Currently HTTP `501 Not Implemented`)

- `/api/battery` — Battery Monitoring
- `/api/predictions/soc` — SOC Prediction
- `/api/predictions/soh` — SOH Prediction
- `/api/predictions/rul` — Remaining Useful Life Prediction
- `/api/charging` — Smart Charging
- `/api/cybersecurity` — Cybersecurity Anomaly Detection
- `/api/analytics` — Analytics and Reports
- `/api/datasets` — Dataset Management

---

## 8. Testing Endpoints via Windows PowerShell

### Health Check
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:8000/health" -Method GET
```

### Register User
```powershell
$regBody = @{
  full_name = "Riya Sharma"
  email     = "riya.sharma@example.com"
  password  = "EvPower#2026"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/auth/register" -Method POST -ContentType "application/json" -Body $regBody
```

### Login & Capture JWT
```powershell
$loginBody = @{
  email    = "riya.sharma@example.com"
  password = "EvPower#2026"
} | ConvertTo-Json

$auth = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/auth/login" -Method POST -ContentType "application/json" -Body $loginBody
$token = $auth.access_token
```

### Get Authenticated Profile
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/auth/me" -Method GET -Headers @{ Authorization = "Bearer $token" }
```

### Logout (Revoke Token)
```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/auth/logout" -Method POST -Headers @{ Authorization = "Bearer $token" }
```

Re-running `GET /api/auth/me` with the same `$token` after logout should return `401 Unauthorized`.

---

## 9. Security Notes

- Passwords are hashed using **Argon2id** (`argon2-cffi`) and never logged or returned.
- JWT tokens carry a unique `jti` claim checked against PostgreSQL `revoked_tokens` on every protected request.
- CORS restricts origins to the configured frontend URLs in `.env`.
- Global exception handling prevents raw stack traces from leaking to API clients.
