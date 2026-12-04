import os

os.environ["MONGO_URI"] = "mongomock://"
os.environ["DEMO_AHORA"] = "2026-12-02T10:15"
os.environ["PERMITIR_X_USUARIO"] = "1"

import pytest
from fastapi.testclient import TestClient

from app.db import get_db
from app.main import app
from app.seed import cargar

H = {"X-Usuario": "u_penelope", "X-Sede": "sede_poblado"}


@pytest.fixture(autouse=True)
def datos():
    cargar(get_db())
    yield


@pytest.fixture
def cli():
    return TestClient(app)


def test_semaforo_y_excel(cli):
    r = cli.get("/api/plus/semaforo", headers=H)
    assert r.status_code == 200
    data = r.json()
    assert "rojos" in data and "ingreso_recuperable" in data

    x = cli.get("/api/plus/exportar-semaforo", headers=H)
    assert x.status_code == 200
    assert len(x.content) > 100


def test_asistente_y_autopilot_ciclo_completo(cli):
    ia = cli.post("/api/plus/asistente", json={"pregunta": "¿Cómo están las citas de hoy?"}, headers=H)
    assert ia.status_code == 200
    assert "respuesta" in ia.json()

    exe = cli.post("/api/plus/autopilot/ejecutar", headers=H)
    assert exe.status_code == 200

    res = cli.get("/api/plus/autopilot", headers=H)
    assert res.status_code == 200
    citas_ia = res.json().get("citas_ia", [])
    if citas_ia:
        cid = citas_ia[0]["cita_id"]
        conf = cli.get(f"/api/plus/responder?cita_id={cid}&accion=confirmar&json=1")
        assert conf.status_code == 200
        assert conf.json()["estado"] == "confirmada"
