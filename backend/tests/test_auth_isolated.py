"""
ISOLATED AUTHENTICATION & SECURITY TESTS (In-Memory SQLite Override)

NOTE: These tests isolate route, schema, Argon2id, JWT, and revocation logic
from PostgreSQL. For real PostgreSQL persistence verification, run
`tests/test_auth_postgres_integration.py`.
"""

from datetime import datetime, timedelta, timezone
import os
import sys
import unittest
from uuid import uuid4

import jwt
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
os.chdir(BACKEND_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.config import get_settings
from app.core.security import verify_password
from app.database import Base, cleanup_expired_revoked_tokens, get_db
from app.main import app
from app.models.user import RevokedToken, User


class IsolatedAuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.settings = get_settings()
        cls.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        cls.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)
        Base.metadata.create_all(bind=cls.engine)

        def override_get_db():
            db = cls.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        cls.prev_overrides = dict(app.dependency_overrides)
        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls) -> None:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(cls.prev_overrides)
        cls.engine.dispose()

    def setUp(self) -> None:
        with self.SessionLocal() as db:
            db.query(RevokedToken).delete()
            db.query(User).delete()
            db.commit()

    def test_validation_rejects_invalid_inputs(self) -> None:
        r_bad_email = self.client.post(
            "/api/auth/register",
            json={"full_name": "Test User", "email": "not-an-email", "password": "ValidPassword1!"},
        )
        self.assertEqual(r_bad_email.status_code, 422)

        r_short_pwd = self.client.post(
            "/api/auth/register",
            json={"full_name": "Test User", "email": "short@example.com", "password": "123"},
        )
        self.assertEqual(r_short_pwd.status_code, 422)

        r_blank_name = self.client.post(
            "/api/auth/register",
            json={"full_name": "   ", "email": "blank@example.com", "password": "ValidPassword1!"},
        )
        self.assertEqual(r_blank_name.status_code, 422)

    def test_register_preserves_password_whitespace_and_hashes_argon2id(self) -> None:
        raw_pwd = " EvPower#2026 "
        r = self.client.post(
            "/api/auth/register",
            json={"fullName": "  Riya   Sharma  ", "email": "RIYA@Example.com", "password": raw_pwd},
        )
        self.assertEqual(r.status_code, 201)
        data = r.json()
        self.assertEqual(data["user"]["full_name"], "Riya Sharma")
        self.assertEqual(data["user"]["email"], "riya@example.com")
        self.assertNotIn("password", data["user"])
        self.assertNotIn("hashed_password", data["user"])

        with self.SessionLocal() as db:
            user = db.query(User).filter(User.email == "riya@example.com").first()
            self.assertIsNotNone(user)
            self.assertTrue(user.hashed_password.startswith("$argon2id$"))
            self.assertNotEqual(user.hashed_password, raw_pwd)
            self.assertTrue(verify_password(raw_pwd, user.hashed_password))
            self.assertFalse(verify_password(raw_pwd.strip(), user.hashed_password))

    def test_duplicate_email_rejected(self) -> None:
        payload = {"full_name": "User One", "email": "dup@example.com", "password": "StrongPassword1!"}
        self.assertEqual(self.client.post("/api/auth/register", json=payload).status_code, 201)
        r_dup = self.client.post("/api/auth/register", json={**payload, "email": "DUP@example.com"})
        self.assertEqual(r_dup.status_code, 409)

    def test_login_jwt_expiration_and_revocation_flow(self) -> None:
        reg = self.client.post(
            "/api/auth/register",
            json={"full_name": "Auth Flow", "email": "flow@example.com", "password": "FlowPassword#9"},
        )
        self.assertEqual(reg.status_code, 201)

        # Wrong password
        bad_login = self.client.post(
            "/api/auth/login",
            json={"email": "flow@example.com", "password": "WrongPassword#9"},
        )
        self.assertEqual(bad_login.status_code, 401)

        # Valid login
        ok_login = self.client.post(
            "/api/auth/login",
            json={"email": "flow@example.com", "password": "FlowPassword#9"},
        )
        self.assertEqual(ok_login.status_code, 200)
        body = ok_login.json()
        token = body["access_token"]
        self.assertEqual(body["token_type"], "bearer")
        self.assertEqual(body["expires_in"], self.settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
        self.assertNotIn("hashed_password", body["user"])

        # Decode and validate claims
        claims = jwt.decode(
            token,
            self.settings.JWT_SECRET_KEY,
            algorithms=[self.settings.JWT_ALGORITHM],
        )
        self.assertEqual(claims["email"], "flow@example.com")
        self.assertEqual(claims["type"], "access")
        self.assertEqual(claims["exp"] - claims["iat"], body["expires_in"])

        # Expired token must be rejected
        now = datetime.now(timezone.utc)
        expired_token = jwt.encode(
            {
                "sub": claims["sub"],
                "email": "flow@example.com",
                "jti": uuid4().hex,
                "iat": int((now - timedelta(hours=2)).timestamp()),
                "exp": int((now - timedelta(hours=1)).timestamp()),
                "type": "access",
            },
            self.settings.JWT_SECRET_KEY,
            algorithm=self.settings.JWT_ALGORITHM,
        )
        r_exp = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
        self.assertEqual(r_exp.status_code, 401)

        # Wrong-type token must be rejected
        refresh_style = jwt.encode(
            {
                "sub": claims["sub"],
                "email": "flow@example.com",
                "jti": uuid4().hex,
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(hours=1)).timestamp()),
                "type": "refresh",
            },
            self.settings.JWT_SECRET_KEY,
            algorithm=self.settings.JWT_ALGORITHM,
        )
        r_type = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {refresh_style}"})
        self.assertEqual(r_type.status_code, 401)

        # Tampered token rejected
        r_bad = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}tampered"})
        self.assertEqual(r_bad.status_code, 401)

        # Missing token rejected
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

        # Valid /me
        r_me = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(r_me.status_code, 200)
        self.assertEqual(r_me.json()["full_name"], "Auth Flow")
        self.assertNotIn("hashed_password", r_me.json())

        # Logout revokes token
        r_logout = self.client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(r_logout.status_code, 200)

        # Re-using revoked token rejected
        r_revoked = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(r_revoked.status_code, 401)

    def test_expired_revoked_token_cleanup_preserves_users(self) -> None:
        self.client.post(
            "/api/auth/register",
            json={"full_name": "Keep Me", "email": "keep@example.com", "password": "StrongPassword1!"},
        )
        now = datetime.now(timezone.utc)
        with self.SessionLocal() as db:
            db.add(RevokedToken(jti="expired-jti", expires_at=now - timedelta(minutes=10)))
            db.add(RevokedToken(jti="active-jti", expires_at=now + timedelta(minutes=30)))
            db.commit()

            removed = cleanup_expired_revoked_tokens(db)
            self.assertEqual(removed, 1)
            self.assertEqual(db.query(RevokedToken).count(), 1)
            self.assertEqual(db.query(User).count(), 1)

    def test_planned_modules_and_security_headers(self) -> None:
        r = self.client.get("/api/modules")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()["implemented"]), 8)
        self.assertEqual(len(r.json()["planned"]), 0)
        self.assertEqual(r.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(r.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(r.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")
        # All operational endpoints now enforce JWT authentication
        for path in [
            "/api/datasets",
            "/api/predictions/status",
            "/api/battery/history",
            "/api/cybersecurity/alerts",
            "/api/analytics/overview",
        ]:
            self.assertEqual(self.client.get(path).status_code, 401, path)


if __name__ == "__main__":
    unittest.main(verbosity=2)
