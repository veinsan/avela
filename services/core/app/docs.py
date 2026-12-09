"""API documentation page at /api/docs: docs.html (landing nav, hero, footer) around Redoc themed with the same tokens."""
import json
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

router = APIRouter()

REDOC_JS = "https://cdn.jsdelivr.net/npm/redoc@2.1.5/bundles/redoc.standalone.js"
MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

# Redoc theme from the same tokens the landing uses; HTTP verbs take the DESIGN.md status colors.
THEME = {
    "spacing": {"unit": 5, "sectionHorizontal": 48, "sectionVertical": 48},
    "colors": {
        "primary": {"main": "#16252D"},
        "success": {"main": "#1E6B3A"},
        "warning": {"main": "#8A4B00"},
        "error": {"main": "#B3261E"},
        "text": {"primary": "#16252D", "secondary": "#52626B"},
        "border": {"dark": "#DCE4E8", "light": "#E9F0F3"},
        "responses": {
            "success": {"color": "#1E6B3A", "backgroundColor": "#E6F4EA"},
            "error": {"color": "#B3261E", "backgroundColor": "#FDECEA"},
            "redirect": {"color": "#8A4B00", "backgroundColor": "#FFF2DF"},
            "info": {"color": "#1F5F99", "backgroundColor": "#EAF2FA"},
        },
        "http": {
            "get": "#1F5F99", "post": "#1E6B3A", "put": "#8A4B00", "patch": "#8A4B00",
            "delete": "#B3261E", "options": "#52626B", "head": "#52626B", "basic": "#52626B", "link": "#52626B",
        },
    },
    "typography": {
        "fontSize": "16px",
        "lineHeight": "1.6",
        "fontFamily": "Onest, system-ui, sans-serif",
        "smoothing": "antialiased",
        "headings": {"fontFamily": "'Bricolage Grotesque', system-ui, sans-serif", "fontWeight": "600",
                     "lineHeight": "1.15"},
        "code": {"fontSize": "13px", "fontFamily": MONO, "color": "#16252D", "backgroundColor": "#E9F0F3",
                 "wrap": True},
        "links": {"color": "#16252D", "visited": "#16252D", "hover": "#52626B", "textDecoration": "underline",
                  "hoverTextDecoration": "underline"},
    },
    "sidebar": {
        "width": "290px", "backgroundColor": "#FFFFFF", "textColor": "#16252D", "activeTextColor": "#16252D",
        "groupItems": {"textTransform": "none"}, "level1Items": {"textTransform": "none"},
        "arrow": {"color": "#52626B"},
    },
    "rightPanel": {"backgroundColor": "#16252D", "textColor": "#FFFFFF", "width": "42%"},
    "codeBlock": {"backgroundColor": "#0C171C"},
    "schema": {"nestedBackground": "#F4F7F8", "linesColor": "#DCE4E8", "typeNameColor": "#52626B",
               "typeTitleColor": "#16252D", "requireLabelColor": "#B3261E"},
}

HTML = ((Path(__file__).with_name("docs.html")).read_text(encoding="utf-8")
        .replace("__THEME__", json.dumps(THEME)).replace("__REDOC_JS__", REDOC_JS))


@router.get("/api/docs", include_in_schema=False)
def docs_page():
    return HTMLResponse(HTML)
