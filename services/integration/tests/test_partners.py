import pytest
from fastapi.testclient import TestClient

from app import flowganic, partners, upstream, veriqu
from app.main import app


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    partners.CACHE.clear()
    for name in ("VERIQU_BASE_URL", "FLOWGANIC_BASE_URL", "FLOWGANIC_AREA_CODES", "AVELA_SNAPSHOT_KEY"):
        monkeypatch.delenv(name, raising=False)


def live(monkeypatch, name, answer):
    """Point an adapter at a live URL whose single response is `answer` (a body or an exception)."""
    monkeypatch.setenv(f"{name}_BASE_URL", f"https://{name.lower()}.test")

    def fake(url, method="GET", headers=None, body=None):
        if isinstance(answer, Exception):
            raise answer
        return answer
    monkeypatch.setattr(upstream, "request_json", fake)


CAFE = {"id": "c1", "name": "Bright Cafe", "address": "Jalan H ITB, Coblong", "area": "Coblong",
        "opening_hours": "", "wifi": True}


def test_mock_cafes_are_labelled_and_keep_only_the_mapped_district():
    out = TestClient(app).get("/areas/bandung/cafes").json()
    assert out["source"] == "Veriqu" and out["isMock"] is True and out["freshness"] == "fresh"
    assert [c["district"] for c in out["data"]] == ["Coblong", "Coblong"]
    assert out["data"][1] == {"id": "mock-cafe-2", "name": "Kedai Contoh Siliwangi", "address": None,
                              "district": "Coblong", "openingHours": None, "wifi": False}


def test_live_veriqu_asks_for_the_district_and_is_not_labelled_mock(monkeypatch):
    seen = []
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api/")
    monkeypatch.setattr(upstream, "request_json", lambda url, **_: seen.append(url) or {"items": [CAFE]})
    out = veriqu.cafes("bandung")
    assert seen == ["https://veriqu.test/api/cafes?perPage=5&sort=-opening_hours,name&filter=area%3D%27Coblong%27"]
    assert out["isMock"] is False and out["data"][0]["name"] == "Bright Cafe" and out["data"][0]["wifi"] is True


def test_cafes_outside_bandung_are_unavailable():
    assert veriqu.cafes("pekanbaru")["freshness"] == "unavailable" and veriqu.cafes("pekanbaru")["covered"] is False


@pytest.mark.parametrize("failure", [upstream.UpstreamError("TimeoutError"), upstream.UpstreamError("HTTP 429"),
                                     {"products": []}, {"items": [{"id": 1}]}])
def test_veriqu_failure_serves_last_good_answer_as_stale_or_unavailable(monkeypatch, failure):  # T-15, T-23
    live(monkeypatch, "VERIQU", failure)
    assert veriqu.cafes("bandung")["freshness"] == "unavailable" and veriqu.cafes("bandung")["data"] is None
    live(monkeypatch, "VERIQU", {"items": [CAFE]})
    good = veriqu.cafes("bandung")
    live(monkeypatch, "VERIQU", failure)
    stale = veriqu.cafes("bandung")
    assert stale["freshness"] == "stale" and stale["data"] == good["data"]
    assert stale["retrievedAt"] == good["retrievedAt"]


def test_waste_recap_sums_the_mapped_rw_per_type():  # T-35
    out = TestClient(app).get("/areas/bandung/waste").json()
    assert out["source"] == "FlowGanic" and out["isMock"] is True
    assert out["data"] == {"areaId": "bandung", "period": None,
                           "items": [{"wasteType": "anorganik", "volumeKg": 27.5},
                                     {"wasteType": "organik", "volumeKg": 48.0},
                                     {"wasteType": "residu", "volumeKg": 0.0}]}


def test_live_flowganic_asks_once_per_rw_with_the_key(monkeypatch):
    calls = []
    monkeypatch.setenv("FLOWGANIC_BASE_URL", "https://flowganic.test/api")
    monkeypatch.setenv("FLOWGANIC_API_KEY", "k")
    monkeypatch.setenv("FLOWGANIC_AREA_CODES", '{"bandung": ["rw05-lebak-siliwangi", "rw03-dago"]}')

    def fake(url, headers=None, **_):
        calls.append((url, headers))
        return {"per_jenis": {"ORGANIK": {"terkelola_kg": 5}}, "sumber": "agregat_anonim"}
    monkeypatch.setattr(upstream, "request_json", fake)
    out = flowganic.waste("bandung")
    assert [u for u, _ in calls] == ["https://flowganic.test/api/rekap?wilayah_id=rw05-lebak-siliwangi",
                                     "https://flowganic.test/api/rekap?wilayah_id=rw03-dago"]
    assert all(h == {"X-API-Key": "k"} for _, h in calls)
    assert out["isMock"] is False and out["data"]["items"] == [{"wasteType": "organik", "volumeKg": 10.0}]


def test_waste_outside_the_mapping_is_unavailable():
    assert flowganic.waste("pekanbaru")["freshness"] == "unavailable" and flowganic.waste("pekanbaru")["covered"] is False


def test_health_reports_push_off_without_a_key():
    assert TestClient(app).get("/health").json()["snapshotPush"] == "off"


def test_cors_is_off_unless_configured():
    r = TestClient(app).get("/health", headers={"Origin": "http://localhost:8081"})
    assert "access-control-allow-origin" not in r.headers
