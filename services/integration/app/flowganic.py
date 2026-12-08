"""Anticorruption layer for FlowGanic's Koordinasi Distribusi Sampah (kononkatanya): managed waste per area (D-41).

FlowGanic reports per RW in Kota Bandung. Avela's `bandung` area maps to FlowGanic's three RW in Coblong; the adapter
asks `/rekap` once per RW and sums `terkelola_kg` per waste type. A record for a code outside the mapping is never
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


def translate(area_id: str, rekaps: list[dict]) -> dict:
    """Sum FlowGanic's per-RW recaps into one list per waste type. Raises KeyError on an undocumented shape."""
    totals: dict[str, float] = {}
    for rekap in rekaps:
        for jenis, row in rekap["per_jenis"].items():
            totals[jenis.lower()] = totals.get(jenis.lower(), 0.0) + float(row["terkelola_kg"])
    # /rekap has no period: it covers every confirmed pickup so far
    return {"areaId": area_id, "period": None,
            "items": [{"wasteType": k, "volumeKg": round(v, 1)} for k, v in sorted(totals.items())]}


def fetch(area_id: str) -> dict:
    base = os.environ.get("FLOWGANIC_BASE_URL")
    codes = area_codes()[area_id]
    if base:
        key = {"X-API-Key": os.environ.get("FLOWGANIC_API_KEY", "")}
        rekaps = [upstream.request_json(f"{base.rstrip('/')}/rekap?wilayah_id={quote(c)}", headers=key)
                  for c in codes]
    else:
        fixture = json.loads(FIXTURE.read_text(encoding="utf-8"))["rekap"]
        rekaps = [fixture[c] for c in codes if c in fixture]
    return translate(area_id, rekaps)


def waste(area_id: str) -> dict:
    is_mock = not os.environ.get("FLOWGANIC_BASE_URL")
    if area_id not in area_codes():  # FlowGanic covers Kota Bandung only: unavailable, not an empty recap
        return {"source": "FlowGanic", "retrievedAt": None, "freshness": "unavailable", "covered": False,
                "isMock": is_mock, "data": None}
    return envelope(f"flowganic:{area_id}", "FlowGanic", is_mock, lambda: fetch(area_id))
