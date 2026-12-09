"""Avela integration service: runs outside the STB (D-34), pushes PM2.5 snapshots to the core on a schedule."""
import asyncio
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import flowganic, openmeteo, veriqu

# Timestamped lines are the partner call evidence in README.txt.
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s",
                    datefmt="%Y-%m-%dT%H:%M:%S%z")
STATE = {"lastPush": None}


async def push_loop(interval_minutes: float) -> None:
    while True:
        STATE["lastPush"] = await asyncio.to_thread(openmeteo.push_all)
        await asyncio.sleep(interval_minutes * 60)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    task = None
    if os.environ.get("AVELA_SNAPSHOT_KEY"):  # without the key the service still serves partner data
        task = asyncio.create_task(push_loop(float(os.environ.get("PUSH_INTERVAL_MINUTES", "60"))))
    yield
    if task:
        task.cancel()


app = FastAPI(title="Avela Integration Service", version="0.2.0", lifespan=lifespan)
# Off unless set: only the Expo web build in development needs CORS; the phone app does not send Origin.
if os.environ.get("AVELA_CORS_ORIGINS"):
    app.add_middleware(CORSMiddleware, allow_origins=os.environ["AVELA_CORS_ORIGINS"].split(","),
                       allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "snapshotPush": "on" if os.environ.get("AVELA_SNAPSHOT_KEY") else "off",
            "lastPush": STATE["lastPush"]}


# The app calls these; the service calls the partners. All always answer 200 with an envelope (NFR-04).
@app.get("/guidance/recipes")
def guidance_recipes():
    return veriqu.recipes()


@app.get("/areas/{area_id}/cafes")
def area_cafes(area_id: str):
    return veriqu.cafes(area_id)


@app.get("/areas/{area_id}/waste")
def area_waste(area_id: str):
    return flowganic.waste(area_id)
