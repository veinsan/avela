import pytest
from fastapi.testclient import TestClient

from app import flowganic, partners, upstream, veriqu
from app.main import app


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    partners.CACHE.clear()
    monkeypatch.setattr(partners, "FRESH_SECONDS", 0)  # every call reaches the stub unless a test says otherwise
    for name in ("VERIQU_BASE_URL", "VERIQU_API_KEY", "FLOWGANIC_BASE_URL", "FLOWGANIC_API_KEY",
                 "FLOWGANIC_AREA_CODES", "AVELA_SNAPSHOT_KEY"):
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


def test_a_good_answer_is_reused_inside_the_window_so_app_traffic_never_floods_a_partner(monkeypatch):
    monkeypatch.setattr(partners, "FRESH_SECONDS", 600)
    seen = []
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api")
    monkeypatch.setattr(upstream, "request_json", lambda url, **_: seen.append(url) or {"items": [CAFE]})
    answers = [veriqu.cafes("bandung") for _ in range(5)]
    assert len(seen) == 1 and all(a == answers[0] and a["freshness"] == "fresh" for a in answers)
    monkeypatch.setattr(partners, "FRESH_SECONDS", 0)  # window over: the next call asks the partner again
    veriqu.cafes("bandung")
    assert len(seen) == 2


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


def test_mock_mode_is_labelled_and_lists_recipes_with_ratings():
    out = TestClient(app).get("/guidance/recipes").json()
    assert out["source"] == "Veriqu" and out["isMock"] is True and out["freshness"] == "fresh"
    first = out["data"][0]
    assert first["name"] == "Bandrek Susu" and first["ratingSummary"] == {"average": 4.4, "count": None}
    assert first["recipe"]["ingredients"] and first["recipe"]["steps"] and first["recipe"]["servings"] == 2


PRODUCT = {"id": "p1", "title": "Wedang", "description": "d", "category": "non-kopi", "rating": 4.5,
           "recipe": {"porsi": 1, "bahan": ["jahe"], "langkah": ["seduh"]}}


def test_live_veriqu_filters_by_category_drops_items_without_a_recipe_and_is_not_mock(monkeypatch):
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api")
    seen = []

    def fake(url, method="GET", headers=None, body=None):
        seen.append((url, headers))
        return {"items": [PRODUCT, {**PRODUCT, "id": "p2", "recipe": None},
                          {**PRODUCT, "id": "p3", "category": "kopi"}]}
    monkeypatch.setattr(upstream, "request_json", fake)
    out = veriqu.recipes()
    assert out["isMock"] is False and [r["id"] for r in out["data"]] == ["p1"]
    assert seen == [("https://veriqu.test/api/products?filter=category%3D%27non-kopi%27&sort=-rating&perPage=20", None)]


def test_live_veriqu_with_a_key_adds_the_review_count_from_signals_and_survives_a_signal_failure(monkeypatch):
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api")
    monkeypatch.setenv("VERIQU_API_KEY", "k-1")
    calls = []

    def fake(url, method="GET", headers=None, body=None):
        calls.append((url, headers))
        if "/signals/" in url:
            if url.endswith("/p2"):
                raise upstream.UpstreamError("HTTP 401")
            return {"avgRating": 4.8, "reviewCount": 12}
        return {"items": [PRODUCT, {**PRODUCT, "id": "p2"}]}
    monkeypatch.setattr(upstream, "request_json", fake)
    out = veriqu.recipes()["data"]
    assert out[0]["ratingSummary"] == {"average": 4.8, "count": 12}
    assert out[1]["ratingSummary"] == {"average": 4.5, "count": None}  # signal failed: the product's own rating
    assert ("https://veriqu.test/api/signals/products/p1", {"X-API-Key": "k-1"}) in calls


@pytest.mark.parametrize("failure", [upstream.UpstreamError("TimeoutError"), upstream.UpstreamError("HTTP 429"),
                                     {"products": []}, {"items": [{"id": 1, "category": "non-kopi",
                                                                    "recipe": {"bahan": ["a"], "langkah": ["b"]}}]}])
def test_veriqu_failure_serves_last_good_answer_as_stale_or_unavailable(monkeypatch, failure):  # T-15, T-23
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api")

    def answer(value):
        def fake(url, method="GET", headers=None, body=None):
            if isinstance(value, Exception):
                raise value
            return value
        return fake
    monkeypatch.setattr(upstream, "request_json", answer(failure))
    assert veriqu.recipes()["freshness"] == "unavailable" and veriqu.recipes()["data"] is None
    monkeypatch.setattr(upstream, "request_json", answer({"items": [PRODUCT]}))
    good = veriqu.recipes()
    monkeypatch.setattr(upstream, "request_json", answer(failure))
    stale = veriqu.recipes()
    assert stale["freshness"] == "stale" and stale["data"] == good["data"]
    assert stale["retrievedAt"] == good["retrievedAt"]


def test_waste_recap_sums_the_mapped_rw_per_type_and_lists_their_processors():  # T-35
    out = TestClient(app).get("/areas/bandung/waste").json()
    assert out["source"] == "FlowGanic" and out["isMock"] is True
    assert out["data"]["items"] == [{"wasteType": "anorganik", "volumeKg": 27.5},
                                    {"wasteType": "organik", "volumeKg": 48.0},
                                    {"wasteType": "residu", "volumeKg": 0.0}]
    assert out["data"]["areaId"] == "bandung" and out["data"]["period"] is None
    names = [p["name"] for p in out["data"]["processors"]]
    assert names == sorted(names) and len(names) == 4
    assert out["data"]["processors"][0] == {"id": "bank-sampah-dago", "name": "Bank Sampah Dago Pojok",
                                            "wasteTypes": ["anorganik"], "capacityKgPerDay": 150}


def test_live_flowganic_asks_once_per_rw_and_once_for_processors_with_the_key(monkeypatch):
    calls = []
    monkeypatch.setenv("FLOWGANIC_BASE_URL", "https://flowganic.test/api")
    monkeypatch.setenv("FLOWGANIC_API_KEY", "k")
    monkeypatch.setenv("FLOWGANIC_AREA_CODES", '{"bandung": ["rw05-lebak-siliwangi", "rw03-dago"]}')

    def fake(url, headers=None, **_):
        calls.append((url, headers))
        if url.endswith("/pengolah"):
            return {"pengolah": [
                {"id": "a", "nama": "Satu", "kapasitas_kg_per_hari": 10, "melayani_wilayah": ["rw03-dago"],
                 "menerima_jenis": ["ORGANIK"]},
                {"id": "b", "nama": "Dua", "kapasitas_kg_per_hari": 10, "melayani_wilayah": ["rw99"],
                 "menerima_jenis": ["ORGANIK"]}]}
        return {"per_jenis": {"ORGANIK": {"terkelola_kg": 5}}, "sumber": "agregat_anonim"}
    monkeypatch.setattr(upstream, "request_json", fake)
    out = flowganic.waste("bandung")
    assert [u for u, _ in calls] == ["https://flowganic.test/api/rekap?wilayah_id=rw05-lebak-siliwangi",
                                     "https://flowganic.test/api/rekap?wilayah_id=rw03-dago",
                                     "https://flowganic.test/api/pengolah"]
    assert all(h == {"X-API-Key": "k"} for _, h in calls)
    assert out["isMock"] is False and out["data"]["items"] == [{"wasteType": "organik", "volumeKg": 10.0}]
    assert [p["id"] for p in out["data"]["processors"]] == ["a"]  # a processor for an unmapped RW is dropped


def test_waste_outside_the_mapping_is_unavailable():
    assert flowganic.waste("pekanbaru")["freshness"] == "unavailable" and flowganic.waste("pekanbaru")["covered"] is False


# Trimmed from a real answer of https://veriqu.stei.fun/api/products on 9 December 2026 (PocketBase list shape).
REAL_VERIQU = {"items": [
    {"category": "non-kopi", "collectionId": "pbc_4092854851", "collectionName": "products",
     "description": "Jahe, sereh, dan gula batu tanpa susu. Hangat dan ringan.", "id": "ke2rlt4hdmqhr3u",
     "price": 16000, "rating": 4.5, "stock": 40, "thumbnail": "", "title": "Wedang Jahe Sereh",
     "recipe": {"bahan": ["40 g jahe, iris tipis", "2 batang sereh"], "langkah": ["Didihkan semua bahan."],
                "porsi": 2}},
    {"category": "non-kopi", "id": "1un5mbukunqv7fy", "price": 28000, "rating": 0, "stock": 35, "thumbnail": "",
     "title": "Matcha Latte", "description": "Matcha.",
     "recipe": {"bahan": ["3 g bubuk matcha"], "langkah": ["Kocok."], "porsi": 1}}],
    "page": 1, "perPage": 20, "totalItems": 2, "totalPages": 1}


def test_adapter_reads_the_real_veriqu_answer_shape(monkeypatch):
    live(monkeypatch, "VERIQU", REAL_VERIQU)
    out = veriqu.recipes()["data"]
    assert out[0] == {"id": "ke2rlt4hdmqhr3u", "name": "Wedang Jahe Sereh",
                      "description": "Jahe, sereh, dan gula batu tanpa susu. Hangat dan ringan.",
                      "ratingSummary": {"average": 4.5, "count": None},
                      "recipe": {"servings": 2, "ingredients": ["40 g jahe, iris tipis", "2 batang sereh"],
                                 "steps": ["Didihkan semua bahan."]}}
    assert out[1]["ratingSummary"] == {"average": None, "count": None}  # rating 0 means no reviews yet



def test_health_reports_push_off_without_a_key():
    assert TestClient(app).get("/health").json()["snapshotPush"] == "off"


def test_cors_is_off_unless_configured():
    r = TestClient(app).get("/health", headers={"Origin": "http://localhost:8081"})
    assert "access-control-allow-origin" not in r.headers


def test_veriqu_key_rides_on_every_call_once_set(monkeypatch):
    monkeypatch.setenv("VERIQU_BASE_URL", "https://veriqu.test/api")
    monkeypatch.setenv("VERIQU_API_KEY", "veriqu-test-key")
    seen = []

    def fake(url, method="GET", headers=None, body=None):
        seen.append((url.split("?")[0], headers))
        return {"items": [CAFE]} if "/cafes" in url else {"items": [PRODUCT]} if "/products" in url else {}
    monkeypatch.setattr(upstream, "request_json", fake)
    veriqu.cafes("bandung")
    veriqu.recipes()
    assert [u for u, _ in seen] == ["https://veriqu.test/api/cafes", "https://veriqu.test/api/products",
                                    "https://veriqu.test/api/signals/products/p1"]
    assert all(h == {"X-API-Key": "veriqu-test-key"} for _, h in seen)
