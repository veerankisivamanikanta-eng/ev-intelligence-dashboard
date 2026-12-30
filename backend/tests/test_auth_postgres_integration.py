"""
REAL POSTGRESQL INTEGRATION TESTS

Verifies the live FastAPI server + real PostgreSQL 17 database (`ev_intelligence_db`)
end-to-end without deleting or modifying any pre-existing user records.
Only the unique temporary test account/token created inside this run is cleaned up.
"""

from datetime import datetime, timedelta, timezone
import os
import sys
import unittest
from uuid import uuid4

import httpx
import jwt
from sqlalchemy import inspect

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
os.chdir(BACKEND_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.config import get_settings
from app.core.security import verify_password
from app.database import SessionLocal, check_database_connection, engine, init_db, verify_schema_tables
from app.models.user import RevokedToken, User

BASE_URL = os.getenv("TEST_API_BASE_URL", "http://127.0.0.1:8000")


class PostgresIntegrationAuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.settings = get_settings()
        db_status = check_database_connection()
        if not db_status["connected"]:
            raise unittest.SkipTest(f"PostgreSQL unreachable: {db_status['error']}")
        if not init_db():
            raise unittest.SkipTest("Failed to safely initialize PostgreSQL schema.")

        cls.client = httpx.Client(base_url=BASE_URL, timeout=15.0)
        try:
            cls.client.get("/")
        except httpx.HTTPError as exc:
            raise unittest.SkipTest(f"Live FastAPI server not reachable at {BASE_URL}: {exc}")

        cls.run_id = uuid4().hex[:10]
        cls.test_email = f"pg.test.{cls.run_id}@example.com"
        cls.test_password = f"PgVerify#{cls.run_id}"
        cls.test_name = f"PG Test {cls.run_id}"
        cls.created_jtis: list[str] = []

    @classmethod
    def tearDownClass(cls) -> None:
        # Clean up ONLY records created by this test run; never touch existing users!
        with SessionLocal() as db:
            if cls.created_jtis:
                db.query(RevokedToken).filter(RevokedToken.jti.in_(cls.created_jtis)).delete(
                    synchronize_session=False
                )
            db.query(User).filter(User.email == cls.test_email).delete(synchronize_session=False)
            db.commit()
        cls.client.close()

    def test_01_live_health_and_schema(self) -> None:
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200, r.text)
        data = r.json()
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["database"]["engine"], "postgresql")
        self.assertEqual(data["database"]["status"], "connected")

        schema = verify_schema_tables()
        self.assertTrue(schema["ok"], str(schema))
        self.assertIn("users", schema["tables"])
        self.assertIn("revoked_tokens", schema["tables"])

        # Verify unique email index exists in PostgreSQL
        insp = inspect(engine)
        user_indexes = insp.get_indexes("users")
        email_unique = any(
            idx.get("unique") and "email" in (idx.get("column_names") or [])
            for idx in user_indexes
        )
        self.assertTrue(email_unique, f"Expected unique index on users.email, got {user_indexes}")

    def test_02_full_postgres_auth_lifecycle(self) -> None:
        # 1. Register user via live HTTP API -> persisted in PostgreSQL
        r_reg = self.client.post(
            "/api/auth/register",
            json={
                "full_name": self.test_name,
                "email": self.test_email,
                "password": self.test_password,
            },
        )
        self.assertEqual(r_reg.status_code, 201, r_reg.text)
        reg_user = r_reg.json()["user"]
        self.assertEqual(reg_user["email"], self.test_email)
        self.assertNotIn("hashed_password", reg_user)
        self.assertNotIn("password", reg_user)

        # 2. Verify row directly in PostgreSQL with fresh session + Argon2id hash
        with SessionLocal() as db:
            db_user = db.query(User).filter(User.email == self.test_email).first()
            self.assertIsNotNone(db_user)
            self.assertEqual(db_user.id, reg_user["id"])
            self.assertTrue(db_user.hashed_password.startswith("$argon2id$"))
            self.assertNotEqual(db_user.hashed_password, self.test_password)
            self.assertTrue(verify_password(self.test_password, db_user.hashed_password))

        # 3. Duplicate email rejected by live API
        r_dup = self.client.post(
            "/api/auth/register",
            json={
                "full_name": "Duplicate Attempt",
                "email": self.test_email.upper(),
                "password": "AnotherStrongPassword!1",
            },
        )
        self.assertEqual(r_dup.status_code, 409, r_dup.text)

        # 4. Incorrect password rejected
        r_wrong = self.client.post(
            "/api/auth/login",
            json={"email": self.test_email, "password": "WrongPassword!99"},
        )
        self.assertEqual(r_wrong.status_code, 401, r_wrong.text)

        # 5. Valid login returns signed JWT
        r_login = self.client.post(
            "/api/auth/login",
            json={"email": self.test_email, "password": self.test_password},
        )
        self.assertEqual(r_login.status_code, 200, r_login.text)
        login_data = r_login.json()
        token = login_data["access_token"]
        self.assertEqual(login_data["token_type"], "bearer")
        self.assertEqual(login_data["expires_in"], self.settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)

        claims = jwt.decode(
            token,
            self.settings.JWT_SECRET_KEY,
            algorithms=[self.settings.JWT_ALGORITHM],
        )
        self.created_jtis.append(claims["jti"])
        self.assertEqual(claims["sub"], str(reg_user["id"]))
        self.assertEqual(claims["exp"] - claims["iat"], login_data["expires_in"])

        # 6. Expired JWT rejected by live server
        now = datetime.now(timezone.utc)
        expired_jwt = jwt.encode(
            {
                "sub": str(reg_user["id"]),
                "email": self.test_email,
                "jti": uuid4().hex,
                "iat": int((now - timedelta(hours=2)).timestamp()),
                "exp": int((now - timedelta(hours=1)).timestamp()),
                "type": "access",
            },
            self.settings.JWT_SECRET_KEY,
            algorithm=self.settings.JWT_ALGORITHM,
        )
        self.assertEqual(
            self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_jwt}"}).status_code,
            401,
        )

        # 7. Protected /api/auth/me works with valid JWT and rejects missing token
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        r_me = self.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(r_me.status_code, 200, r_me.text)
        me = r_me.json()
        self.assertEqual(me["full_name"], self.test_name)
        self.assertEqual(me["email"], self.test_email)
        self.assertNotIn("hashed_password", me)

        # 8. Logout invalidates token in PostgreSQL `revoked_tokens`
        r_logout = self.client.post(
            "/api/auth/logout",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(r_logout.status_code, 200, r_logout.text)

        with SessionLocal() as db:
            rev = db.query(RevokedToken).filter(RevokedToken.jti == claims["jti"]).first()
            self.assertIsNotNone(rev)

        # 9. Re-using revoked token rejected by live server
        r_after_logout = self.client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(r_after_logout.status_code, 401, r_after_logout.text)

    def test_03_security_headers_and_cors(self) -> None:
        r = self.client.get("/health")
        self.assertEqual(r.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(r.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(r.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin")

        r_opt = self.client.options(
            "/api/auth/login",
            headers={
                "Origin": "http://localhost:4173",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertEqual(r_opt.status_code, 200)
        self.assertEqual(r_opt.headers.get("access-control-allow-origin"), "http://localhost:4173")


if __name__ == "__main__":
    unittest.main(verbosity=2)
