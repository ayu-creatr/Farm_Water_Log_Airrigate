import csv
import io
from decimal import Decimal, localcontext
from statistics import median
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from .models import Farm, MeterReading
from .schemas import ReadingCreate, Summary, UploadReport, RejectedRow


def get_farm(db: Session, farm_id: int) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(404, 'Farm not found')
    return farm


def add_reading(db: Session, farm_id: int, data: ReadingCreate, source: str) -> MeterReading:
    """Shared rule for manual and CSV input; flush makes earlier CSV rows visible."""
    existing = db.scalar(select(MeterReading.id).where(MeterReading.farm_id == farm_id, MeterReading.reading_date == data.reading_date))
    if existing is not None:
        raise HTTPException(409, f'Duplicate date {data.reading_date}')
    volumes = list(db.scalars(select(MeterReading.volume_m3).where(MeterReading.farm_id == farm_id)))
    reason = None
    if len(volumes) >= 5:
        middle = median(volumes)
        if Decimal(str(data.volume_m3)) > 3 * Decimal(str(middle)):
            reason = f'Over 3× farm median ({data.volume_m3:g} m³ vs median {middle:g} m³)'
    reading = MeterReading(farm_id=farm_id, **data.model_dump(), source=source, is_flagged=reason is not None, flag_reason=reason)
    # A savepoint prevents a concurrent duplicate from invalidating the CSV transaction.
    try:
        with db.begin_nested():
            db.add(reading)
            db.flush()
    except IntegrityError as exc:
        raise HTTPException(409, f'Duplicate date {data.reading_date}') from exc
    return reading


def import_csv(db: Session, farm_id: int, content: bytes) -> UploadReport:
    try:
        decoded = content.decode('utf-8-sig')
    except UnicodeDecodeError as exc:
        raise HTTPException(400, 'CSV must be UTF-8 encoded') from exc
    reader = csv.reader(io.StringIO(decoded, newline=''), strict=True)
    try:
        header = next(reader, None)
    except csv.Error as exc:
        raise HTTPException(400, 'Invalid CSV header') from exc
    if not header or len(header) != 2 or set(header) != {'reading_date', 'volume_m3'}:
        raise HTTPException(400, 'CSV must contain exactly reading_date and volume_m3 columns')
    report = UploadReport(saved=0, flagged=0, rejected=[])
    while True:
        line = reader.line_num + 1
        try:
            row = next(reader)
        except StopIteration:
            break
        except csv.Error as exc:
            report.rejected.append(RejectedRow(row=line, reason=f'Malformed CSV: {exc}'))
            continue
        if len(row) != 2:
            report.rejected.append(RejectedRow(row=line, reason='Expected two columns'))
            continue
        raw = dict(zip(header, row))
        try:
            # ISO dates are required for file rows, not timestamps or epoch values.
            from datetime import date
            try:
                day = date.fromisoformat(raw['reading_date'].strip())
                if day.isoformat() != raw['reading_date'].strip():
                    raise ValueError
            except ValueError:
                raise HTTPException(422, f"Invalid date {raw['reading_date']!r}; use YYYY-MM-DD")
            data = ReadingCreate(reading_date=day, volume_m3=raw['volume_m3'].strip())
            reading = add_reading(db, farm_id, data, 'csv')
        except ValidationError as exc:
            error = exc.errors()[0]
            report.rejected.append(RejectedRow(row=line, reason=f"{error['loc'][0]}: {error['msg']}"))
        except HTTPException as exc:
            report.rejected.append(RejectedRow(row=line, reason=str(exc.detail)))
        else:
            report.saved += 1
            report.flagged += int(reading.is_flagged)
    db.commit()
    return report


def calculate_summary(farm: Farm, readings: list[MeterReading]) -> Summary:
    baseline = [Decimal(str(r.volume_m3)) for r in readings if not r.is_flagged and r.reading_date < farm.automation_installed_on]
    post = [Decimal(str(r.volume_m3)) for r in readings if not r.is_flagged and r.reading_date >= farm.automation_installed_on]
    counts = dict(baseline_count=len(baseline), post_count=len(post))
    if not baseline or not post:
        return Summary(status='insufficient_data', **counts)
    with localcontext() as ctx:
        ctx.prec = 40
        b, p = sum(baseline)/len(baseline), sum(post)/len(post)
        # Multiply before division, minimizing rounding around credit boundaries.
        saved_numerator = max(Decimal(0), sum(baseline)*len(post)-sum(post)*len(baseline))
        saved = saved_numerator / len(baseline)
        credits = int(saved_numerator // (1000*len(baseline)))
        reduction = (b-p)/b*100 if b else None
    return Summary(status='ok', **counts, baseline_daily=float(b), post_daily=float(p), reduction_percent=float(reduction) if reduction is not None else None, water_saved_m3=float(saved), credits=credits)
