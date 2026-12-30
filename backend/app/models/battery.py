from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class BatteryReading(Base):
    """Timestamped battery telemetry reading stored in PostgreSQL."""

    __tablename__ = "battery_readings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, autoincrement=True)
    vehicle_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False, default="EV-DEMO-78KWH-01")
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        index=True,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    voltage_v: Mapped[float] = mapped_column(Float, nullable=False)
    current_a: Mapped[float] = mapped_column(Float, nullable=False)
    temperature_c: Mapped[float] = mapped_column(Float, nullable=False)
    soc_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    soh_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    power_kw: Mapped[float] = mapped_column(Float, nullable=False)

    charging_status: Mapped[str] = mapped_column(String(24), nullable=False)  # charging | discharging | idle
    health_indicator: Mapped[str] = mapped_column(String(24), nullable=False)  # optimal | warning | critical

    predicted_soc_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    predicted_soh_pct: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Explicitly distinguishes ingested, historical replay, and simulated replay data
    data_source: Mapped[str] = mapped_column(String(32), nullable=False, default="api_ingested")

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        default=lambda: datetime.now(timezone.utc),
    )
