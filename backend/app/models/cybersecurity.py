from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class SecurityAlert(Base):
    """Timestamped cybersecurity / telemetry anomaly alert stored in PostgreSQL."""

    __tablename__ = "security_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    alert_code: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    vehicle_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False, default="EV-DEMO-78KWH-01")
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        index=True,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    event_type: Mapped[str] = mapped_column(String(120), nullable=False)
    source: Mapped[str] = mapped_column(String(64), nullable=False, default="BMS-Telemetry")
    severity: Mapped[str] = mapped_column(String(16), index=True, nullable=False)  # normal | warning | critical
    is_anomaly: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    anomaly_score: Mapped[float] = mapped_column(Float, nullable=False)  # normalized 0.0 - 1.0
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False)  # integer 0 - 100
    detection_method: Mapped[str] = mapped_column(String(64), nullable=False)

    details: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    is_synthetic_test: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    telemetry_snapshot: Mapped[str] = mapped_column(Text, nullable=False, default="{}")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )
