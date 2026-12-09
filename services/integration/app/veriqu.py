"""Anticorruption layer for Veriqu's cafe directory (OpenStreetMap data for Kota Bandung) (D-41).

Avela shows the cafes in the kecamatan its area maps to, as indoor places to wait while the air is smoky. The
endpoint is public, so no key is needed. With VERIQU_BASE_URL empty the adapter reads a fixture in Veriqu's own
shape and every answer says isMock (D-35)."""
import json
import os
import pathlib
from urllib.parse import quote

from . import upstream
from .partners import envelope

FIXTURE = pathlib.Path(__file__).parent.parent / "fixtures" / "veriqu_cafes.json"
# Avela area to Veriqu's `area` (kecamatan). Coblong is also FlowGanic's pilot, so the three services meet there.
AREA_DISTRICTS = {"bandung": "Coblong"}
LIMIT = 5


def translate(item: dict) -> dict:
    """Veriqu's cafe to Avela's indoor place. Raises KeyError when the shape is not the documented one."""
    return {"id": item["id"], "name": item["name"], "address": item["address"] or None,
            "district": item["area"], "openingHours": item.get("opening_hours") or None,
            "wifi": bool(item.get("wifi"))}


def fetch(district: str) -> list[dict]:
    base = os.environ.get("VERIQU_BASE_URL")
    if base:
        query = quote(f"area='{district}'")
        raw = upstream.request_json(f"{base.rstrip('/')}/cafes?perPage={LIMIT}&sort=-opening_hours,name&filter={query}")
        items = raw["items"]
    else:
        items = [i for i in json.loads(FIXTURE.read_text(encoding="utf-8"))["items"] if i["area"] == district]
    return [translate(i) for i in items[:LIMIT]]


def cafes(area_id: str) -> dict:
    is_mock = not os.environ.get("VERIQU_BASE_URL")
    district = AREA_DISTRICTS.get(area_id)
    if not district:  # Veriqu covers Kota Bandung only: say unavailable, not an empty list
        return {"source": "Veriqu", "retrievedAt": None, "freshness": "unavailable", "covered": False,
                "isMock": is_mock, "data": None}
    return envelope(f"veriqu:{area_id}", "Veriqu", is_mock, lambda: fetch(district))
