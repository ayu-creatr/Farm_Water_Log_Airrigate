from datetime import date
from sqlalchemy import CheckConstraint, Date, Float, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base

class Farm(Base):
    __tablename__ = 'farms'
    __table_args__ = (CheckConstraint('area_hectares > 0'), CheckConstraint("irrigation_type IN ('flood','drip','sprinkler')"))
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    owner_name: Mapped[str] = mapped_column(String(120))
    area_hectares: Mapped[float] = mapped_column(Float)
    crop: Mapped[str] = mapped_column(String(80), index=True)
    irrigation_type: Mapped[str] = mapped_column(String(12))
    automation_installed_on: Mapped[date] = mapped_column(Date)
    readings: Mapped[list['MeterReading']] = relationship(back_populates='farm', cascade='all, delete-orphan')

class MeterReading(Base):
    __tablename__ = 'meter_readings'
    __table_args__ = (UniqueConstraint('farm_id', 'reading_date', name='uq_farm_date'), CheckConstraint('volume_m3 >= 0'), CheckConstraint("source IN ('manual','csv')"))
    id: Mapped[int] = mapped_column(primary_key=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey('farms.id', ondelete='CASCADE'), index=True)
    reading_date: Mapped[date] = mapped_column(Date)
    volume_m3: Mapped[float] = mapped_column(Float)
    source: Mapped[str] = mapped_column(String(6))
    is_flagged: Mapped[bool] = mapped_column(default=False)
    flag_reason: Mapped[str | None] = mapped_column(String(250), nullable=True)
    farm: Mapped[Farm] = relationship(back_populates='readings')
