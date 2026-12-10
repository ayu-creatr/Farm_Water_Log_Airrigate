from datetime import date, timedelta
from pathlib import Path
import pytest

SAMPLE = Path(__file__).resolve().parents[2] / 'data' / 'green_acres_readings.csv'
FARM = dict(name='Green Acres',owner_name='R. Sharma',area_hectares=4.5,crop='sugarcane',irrigation_type='drip',automation_installed_on='2026-09-01')

def farm(client, **changes):
    result=client.post('/farms',json={**FARM,**changes})
    assert result.status_code==201,result.text
    return result.json()['id']

def reading(client, fid, day, volume):
    return client.post(f'/farms/{fid}/readings',json={'reading_date':str(day),'volume_m3':volume})

def upload(client, fid, content):
    return client.post(f'/farms/{fid}/readings/upload',files={'file':('readings.csv',content,'text/csv')})

def summary(client, fid):
    response=client.get(f'/farms/{fid}/summary')
    assert response.status_code==200,response.text
    return response.json()

def test_farms_crud_filter(client):
    fid=farm(client)
    farm(client,name='Another',crop='wheat')
    assert len(client.get('/farms').json())==2
    assert len(client.get('/farms?crop=SUGARCANE').json())==1
    assert client.get(f'/farms/{fid}').json()['name']=='Green Acres'
    assert client.patch(f'/farms/{fid}',json={'crop':' Maize ','area_hectares':7}).json()['crop']=='maize'
    assert client.patch(f'/farms/{fid}',json={'name':None}).status_code==422
    assert client.post('/farms',json={**FARM,'area_hectares':0}).status_code==422
    assert client.get('/farms/999').status_code==404

def test_worked_example(client):
    fid=farm(client,automation_installed_on='2020-01-04')
    for i,value in enumerate([100,110,90,70,80],1):
        assert reading(client,fid,f'2020-01-0{i}',value).status_code==201
    assert summary(client,fid)==dict(status='ok',baseline_count=3,post_count=2,baseline_daily=100,post_daily=75,reduction_percent=25,water_saved_m3=50,credits=0)

def test_validation_and_per_farm_unique(client):
    a,b=farm(client),farm(client,name='Other')
    assert reading(client,a,'2020-01-01',-1).status_code==422
    assert reading(client,a,date.today()+timedelta(days=1),1).status_code==422
    assert reading(client,a,'not-a-date',10).status_code==422
    assert reading(client,a,'2020-01-01',10).status_code==201
    assert reading(client,a,'2020-01-01',10).status_code==409
    assert reading(client,b,'2020-01-01',10).status_code==201
    assert reading(client,999,'2020-01-01',10).status_code==404
    assert len(client.get(f'/farms/{a}/readings').json())==1

def test_flag_threshold_and_filter(client):
    fid=farm(client,automation_installed_on='2020-01-05')
    for i in range(1,6):
        assert not reading(client,fid,f'2020-01-0{i}',100).json()['is_flagged']
    assert not reading(client,fid,'2020-01-06',300).json()['is_flagged']
    flag=reading(client,fid,'2020-01-07',301).json()
    assert flag['is_flagged'] and 'median 100' in flag['flag_reason']
    assert summary(client,fid)['post_count']==2
    result=client.get(f'/farms/{fid}/readings?from=2020-01-05&to=2020-01-07').json()
    assert [r['reading_date'] for r in result]==['2020-01-05','2020-01-06','2020-01-07']
    assert client.get(f'/farms/{fid}/readings?from=2020-02-01&to=2020-01-01').status_code==400

def test_insufficient_data_and_zero_baseline(client):
    fid=farm(client,automation_installed_on='2020-01-02')
    assert summary(client,fid)=={'status':'insufficient_data','baseline_count':0,'post_count':0}
    reading(client,fid,'2020-01-01',0)
    assert summary(client,fid)['status']=='insufficient_data'
    reading(client,fid,'2020-01-02',10)
    result=summary(client,fid)
    assert result['status']=='ok' and result['water_saved_m3']==0 and result['credits']==0
    assert 'reduction_percent' not in result

def test_clamp_after_sum_and_credit_boundary(client):
    fid=farm(client,automation_installed_on='2020-01-03')
    for i,v in enumerate([100,100,0,150],1):reading(client,fid,f'2020-01-0{i}',v)
    assert summary(client,fid)['water_saved_m3']==50
    fid=farm(client,automation_installed_on='2020-01-02')
    reading(client,fid,'2020-01-01',1000)
    reading(client,fid,'2020-01-02',0)
    assert summary(client,fid)['credits']==1

def test_csv_mixed_rows_and_bad_header(client):
    fid=farm(client)
    assert upload(client,fid,b'x,y\n1,2').status_code==400
    content=b'reading_date,volume_m3\n2020-01-01,1\n2020-01-02,NaN\n2020-01-03,2\n2020-01-04\n2020-01-05,3\n'
    r=upload(client,fid,content).json()
    assert r['saved']==3 and r['flagged']==0 and [x['row'] for x in r['rejected']]==[3,5]

def test_actual_assignment_sample(client, monkeypatch):
    # Freeze the validation clock to the assignment's submission date.
    class AssignmentDate(date):
        @classmethod
        def today(cls):
            return cls(2026, 12, 10)
    monkeypatch.setattr('app.schemas.date', AssignmentDate)
    fid=farm(client)
    response=upload(client,fid,SAMPLE.read_bytes())
    assert response.status_code==200,response.text
    r=response.json()
    assert (r['saved'],r['flagged'],len(r['rejected']))==(122,2,4)
    assert [x['row'] for x in r['rejected']]==[22,47,62,92]
    rows=client.get(f'/farms/{fid}/readings').json()
    assert [x['reading_date'] for x in rows if x['is_flagged']]==['2026-08-20','2026-10-05']
    s=summary(client,fid)
    assert (s['baseline_count'],s['post_count'],s['credits'])==(60,60,2)
    assert s['baseline_daily']==pytest.approx(119.56833333333333)
    assert s['post_daily']==pytest.approx(82.03166666666667)
    assert s['reduction_percent']==pytest.approx(31.393484897060254)
    assert s['water_saved_m3']==pytest.approx(2252.2)
    export=client.get(f'/farms/{fid}/export')
    assert export.status_code==200 and '2252.2' in export.text and '2026-08-20' in export.text
    second=upload(client,fid,SAMPLE.read_bytes()).json()
    assert second['saved']==0 and len(second['rejected'])==126
