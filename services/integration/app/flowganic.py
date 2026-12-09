"""Anticorruption layer for FlowGanic's Koordinasi Distribusi Sampah (kononkatanya): managed waste per area (D-41).

FlowGanic reports per RW in Kota Bandung. Avela's `bandung` area maps to FlowGanic's three RW in Coblong; the adapter
asks `/rekap` once per RW and sums `terkelola_kg` per waste type, and asks `/pengolah` once for the processors that
serve those RWs (`processors`, shown as drop-off places). A record for a code outside the mapping is never
requested, so nothing is guessed (T-35). With FLOWGANIC_BASE_URL empty the adapter reads a fixture in FlowGanic's own
shape and every answer says isMock (D-35)."""
import json
import os
import pathlib
from urllib.parse import quote

from . import upstream
from .partners import envelope

FIXTURE = pathlib.Path(__file__).parent.parent / "fixtures" / "flowganic_rekap.json"
# FlowGanic's wilayah ids from their GET /wilayah (README, 20 Nov). Override with FLOWGANIC_AREA_CODES as JSON.
AREA_CODES = {"bandung": ["rw05-lebak-siliwangi", "rw07-lebak-gede", "rw03-dago"]}


def area_codes() -> dict[str, list[str]]:
    raw = os.environ.get("FLOWGANIC_AREA_CODES")
    return json.loads(raw) if raw else AREA_CODES


def translate(area_id: str, rekaps: list[dict], processors: list[dict] | None = None) -> dict:
    """Sum FlowGanic's per-RW recaps into one list per waste type, and keep the processors that serve a mapped RW.
    Raises KeyError on an undocumented shape."""
    codes = set(area_codes().get(area_id, []))
    served = [{"id": str(p["id"]), "name": p["nama"], "wasteTypes": sorted(j.lower() for j in p["menerima_jenis"]),
               "capacityKgPerDay": int(p["kapasitas_kg_per_hari"])}
              for p in processors or [] if codes.intersection(p["melayani_wilayah"])]
    totals: dict[str, float] = {}
    for rekap in rekaps:
        for jenis, row in rekap["per_jenis"].items():
            totals[jenis.lower()] = totals.get(jenis.lower(), 0.0) + float(row["terkelola_kg"])
    # /rekap has no period: it covers every confirmed pickup so far
    return {"areaId": area_id, "period": None,
            "items": [{"wasteType": k, "volumeKg": round(v, 1)} for k, v in sorted(totals.items())],
            "processors": sorted(served, key=lambda x: x["name"])}


def fetch(area_id: str) -> dict:
    base = os.environ.get("FLOWGANIC_BASE_URL")
    codes = area_codes()[area_id]
    if base:
        key = {"X-API-Key": os.environ.get("FLOWGANIC_API_KEY", "")}
        root = base.rstrip("/")
        rekaps = [upstream.request_json(f"{root}/rekap?wilayah_id={quote(c)}", headers=key) for c in codes]
        processors = upstream.request_json(f"{root}/pengolah", headers=key)["pengolah"]
    else:
        fixture = json.loads(FIXTURE.read_text(encoding="utf-8"))
        rekaps = [fixture["rekap"][c] for c in codes if c in fixture["rekap"]]
        processors = fixture["pengolah"]["pengolah"]
    return translate(area_id, rekaps, processors)


def waste(area_id: str) -> dict:
    is_mock = not os.environ.get("FLOWGANIC_BASE_URL")
    if area_id not in area_codes():  # FlowGanic covers Kota Bandung only: unavailable, not an empty recap
        return {"source": "FlowGanic", "retrievedAt": None, "freshness": "unavailable", "covered": False,
                "isMock": is_mock, "data": None}
    return envelope(f"flowganic:{area_id}", "FlowGanic", is_mock, lambda: fetch(area_id))
