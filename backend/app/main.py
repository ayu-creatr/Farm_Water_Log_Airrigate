import csv
import io
from contextlib import asynccontextmanager
from datetime import date
from typing import Annotated
from fastapi import FastAPI, Depends, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session
from .database import Base, engine, get_db
from .models import Farm, MeterReading
from .schemas import FarmCreate, FarmUpdate, FarmOut, ReadingCreate, ReadingOut, Summary, UploadReport
from .services import get_farm, add_reading, import_csv, calculate_summary

@asynccontextmanager
async def lifespan(_app):
    Base.metadata.create_all(engine)
    yield

app = FastAPI(title='Farm Water Log API', version='1.0.0', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=['http://localhost:5173','http://127.0.0.1:5173'], allow_methods=['GET','POST','PATCH','DELETE'], allow_headers=['*'])
DB = Annotated[Session, Depends(get_db)]

@app.get('/health')
def health():
    return {'status': 'ok'}

@app.post('/farms', response_model=FarmOut, status_code=201)
def create_farm(data: FarmCreate, db: DB):
    farm = Farm(**data.model_dump())
    db.add(farm)
    db.commit()
    return farm

@app.get('/farms', response_model=list[FarmOut])
def list_farms(db: DB, crop: str | None = None):
    query = select(Farm).order_by(Farm.name, Farm.id)
    if crop and crop.strip():
        query = query.where(Farm.crop == crop.strip().lower())
    return list(db.scalars(query))

@app.get('/farms/{farm_id}', response_model=FarmOut)
def farm_detail(farm_id: int, db: DB):
    return get_farm(db, farm_id)

@app.patch('/farms/{farm_id}', response_model=FarmOut)
def update_farm(farm_id: int, data: FarmUpdate, db: DB):
    farm = get_farm(db, farm_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(farm, key, value)
    db.commit()
    return farm

@app.delete('/farms/{farm_id}', status_code=204, response_class=Response)
def delete_farm(farm_id: int, db: DB):
    # ORM delete-orphan cascade removes the farm's readings in the same transaction.
    farm = get_farm(db, farm_id)
    db.delete(farm)
    db.commit()
    return Response(status_code=204)

@app.post('/farms/{farm_id}/readings', response_model=ReadingOut, status_code=201)
def create_reading(farm_id: int, data: ReadingCreate, db: DB):
    get_farm(db, farm_id)
    reading = add_reading(db, farm_id, data, 'manual')
    db.commit()
    return reading

@app.get('/farms/{farm_id}/readings', response_model=list[ReadingOut])
def list_readings(farm_id: int, db: DB, date_from: Annotated[date | None, Query(alias='from')] = None, date_to: Annotated[date | None, Query(alias='to')] = None):
    get_farm(db, farm_id)
    if date_from and date_to and date_from > date_to:
        raise HTTPException(400, 'From date must be on or before to date')
    query = select(MeterReading).where(MeterReading.farm_id == farm_id).order_by(MeterReading.reading_date)
    if date_from:
        query = query.where(MeterReading.reading_date >= date_from)
    if date_to:
        query = query.where(MeterReading.reading_date <= date_to)
    return list(db.scalars(query))

@app.post('/farms/{farm_id}/readings/upload', response_model=UploadReport)
def upload(farm_id: int, db: DB, file: UploadFile = File(...)):
    get_farm(db, farm_id)
    content = file.file.read(2*1024*1024 + 1)
    if len(content) > 2*1024*1024:
        raise HTTPException(400, 'CSV exceeds the 2 MB limit')
    return import_csv(db, farm_id, content)

@app.get('/farms/{farm_id}/summary', response_model=Summary, response_model_exclude_none=True)
def summary(farm_id: int, db: DB):
    farm = get_farm(db, farm_id)
    return calculate_summary(farm, list_readings(farm_id, db))

@app.get('/farms/{farm_id}/export')
def export_evidence(farm_id: int, db: DB):
    farm = get_farm(db, farm_id)
    readings = list_readings(farm_id, db)
    result = calculate_summary(farm, readings)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(['farm_id', 'automation_installed_on', *result.model_dump().keys()])
    writer.writerow([farm.id, farm.automation_installed_on, *result.model_dump().values()])
    writer.writerow([])
    writer.writerow(['reading_date','volume_m3','source','is_flagged','flag_reason'])
    for r in readings:
        writer.writerow([r.reading_date,r.volume_m3,r.source,r.is_flagged,r.flag_reason or ''])
    return Response(buffer.getvalue(), media_type='text/csv', headers={'Content-Disposition': f'attachment; filename="farm-{farm_id}-evidence.csv"'})
