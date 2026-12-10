from sqlalchemy import select
from app.database import get_db
from app.main import app
from app.models import MeterReading


def test_delete_farm_cascades_and_preserves_other_farms(client):
    data = dict(name='Delete me', owner_name='Tester', area_hectares=1,
                crop='wheat', irrigation_type='drip', automation_installed_on='2020-01-02')
    a = client.post('/farms', json=data).json()['id']
    b = client.post('/farms', json={**data, 'name': 'Keep me'}).json()['id']
    for fid in (a, b):
        for day in ('2020-01-01', '2020-01-02'):
            assert client.post(f'/farms/{fid}/readings', json={'reading_date': day, 'volume_m3': 100}).status_code == 201
    preflight = client.options(f'/farms/{a}', headers={'Origin': 'http://127.0.0.1:5173', 'Access-Control-Request-Method': 'DELETE'})
    assert preflight.status_code == 200
    assert 'DELETE' in preflight.headers['access-control-allow-methods']
    deleted = client.delete(f'/farms/{a}')
    assert deleted.status_code == 204 and not deleted.content
    assert client.get(f'/farms/{a}').status_code == 404
    assert client.get(f'/farms/{a}/readings').status_code == 404
    assert client.delete(f'/farms/{a}').status_code == 404
    assert [f['id'] for f in client.get('/farms').json()] == [b]
    assert len(client.get(f'/farms/{b}/readings').json()) == 2
    # Inspect physical rows rather than relying only on the 404 guard.
    gen = app.dependency_overrides[get_db]()
    db = next(gen)
    try:
        assert list(db.scalars(select(MeterReading.farm_id))) == [b, b]
    finally:
        gen.close()
