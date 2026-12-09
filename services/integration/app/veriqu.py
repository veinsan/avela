"""Anticorruption layer for Veriqu's cafe directory (OpenStreetMap data for Kota Bandung) (D-41).

Avela shows the cafes in the kecamatan its area maps to, as indoor places to wait while the air is smoky. The
endpoint is public today; when VERIQU_API_KEY is set every call sends it as X-API-Key, so Veriqu can lock its routes
without a code change here. With VERIQU_BASE_URL empty the adapter reads a fixture in Veriqu's own
shape and every answer says isMock (D-35).

The same module also adapts Veriqu's menu as home recipes (`recipes()`): non-coffee drinks that carry a recipe, shown in
Panduan for the days a resident stays indoors. Their rating is Veriqu's own `rating`; with VERIQU_API_KEY the adapter
also asks the partner-only `/signals/products/{id}` for the review count (Veriqu hides counts of 1 to 4 as null)."""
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


def _auth() -> dict | None:
    key = os.environ.get("VERIQU_API_KEY")
    return {"X-API-Key": key} if key else None


def translate(item: dict) -> dict:
    """Veriqu's cafe to Avela's indoor place. Raises KeyError when the shape is not the documented one."""
    return {"id": item["id"], "name": item["name"], "address": item["address"] or None,
            "district": item["area"], "openingHours": item.get("opening_hours") or None,
            "wifi": bool(item.get("wifi"))}


def fetch(district: str) -> list[dict]:
    base = os.environ.get("VERIQU_BASE_URL")
    if base:
        query = quote(f"area='{district}'")
        raw = upstream.request_json(f"{base.rstrip('/')}/cafes?perPage={LIMIT}&sort=-opening_hours,name&filter={query}",
                                    headers=_auth())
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


RECIPE_FIXTURE = pathlib.Path(__file__).parent.parent / "fixtures" / "veriqu_recipes.json"
CATEGORIES = ("non-kopi",)


def _recipe(item: dict) -> dict | None:
    r = item.get("recipe")
    if not isinstance(r, dict) or not r.get("bahan") or not r.get("langkah"):
        return None  # a menu item without a usable recipe is dropped, never guessed
    return {"servings": r.get("porsi"), "ingredients": [str(b) for b in r["bahan"]],
            "steps": [str(s) for s in r["langkah"]]}


def translate_recipe(item: dict, signal: dict | None = None) -> dict | None:
    """Veriqu's product to Avela's recipe item; None when it has no recipe. Raises KeyError on an unexpected shape."""
    recipe = _recipe(item)
    if recipe is None:
        return None
    signal = signal or {}
    average = signal.get("avgRating")
    if average is None:
        average = float(item["rating"]) if item.get("rating") else None  # 0 means no reviews yet
    return {"id": str(item["id"]), "name": item["title"], "description": item.get("description") or "",
            "ratingSummary": {"average": None if average is None else round(float(average), 1),
                              "count": signal.get("reviewCount")},
            "recipe": recipe}


def _signal(root: str, key: str, product_id: str) -> dict | None:
    try:
        return upstream.request_json(f"{root}/signals/products/{quote(product_id)}", headers={"X-API-Key": key})
    except upstream.UpstreamError:
        return None  # the rating still shows from the product itself


def fetch_recipes() -> list[dict]:
    base = os.environ.get("VERIQU_BASE_URL")
    key = os.environ.get("VERIQU_API_KEY")
    if base:
        root = base.rstrip("/")
        flt = quote(" || ".join(f"category='{c}'" for c in CATEGORIES))
        items = upstream.request_json(f"{root}/products?filter={flt}&sort=-rating&perPage=20", headers=_auth())["items"]
    else:
        root, items = None, json.loads(RECIPE_FIXTURE.read_text(encoding="utf-8"))["items"]
    out = []
    for item in items:
        if item.get("category") not in CATEGORIES:
            continue
        translated = translate_recipe(item, _signal(root, key, str(item["id"])) if root and key else None)
        if translated:
            out.append(translated)
        if len(out) == LIMIT:
            break
    return out


def recipes() -> dict:
    return envelope("veriqu:recipes", "Veriqu", not os.environ.get("VERIQU_BASE_URL"), fetch_recipes)
