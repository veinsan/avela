import os
import sqlite3
from contextlib import asynccontextmanager

from fastapi import APIRouter, Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import care, docs, environment, errors, facilities, guidance, results, signal
from .db import get_db, init_db
from .errors import ApiError, not_found
from .seed import ACCOUNTS
from .security import _secret, current_account, issue_token, verify_password


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _secret()  # fail fast at startup when the signing secret is missing
    init_db()
    yield


# The class tunnel only forwards /api/* to the gateway, so docs live under /api too: Redoc at /api/docs
# (docs.py), Swagger UI at /api/swagger for trying requests.
TAGS = [
    {"name": "Akun", "description": "Masuk dengan kata sandi, atau satu ketuk untuk akun demo saat mode demo nyala, lalu baca peran serta fasilitas akun dari token."},
    {"name": "Laporan gejala", "description": "Warga membuat dan memantau laporan; petugas fasilitas mengklaim, "
     "meminta informasi, menanggapi, dan menutupnya. Setiap perubahan status memakai `expectedVersion`."},
    {"name": "Hasil pemeriksaan", "description": "Petugas menyusun dan menerbitkan hasil; hanya pemilik laporan "
     "yang bisa membacanya."},
    {"name": "Wilayah dan udara", "description": "Wilayah pilot, prakiraan PM2.5 terbaru, dan saran harian. "
     "Kelompok mitra memakai `X-API-Key`, aplikasi Avela memakai token login."},
    {"name": "Sinyal kesehatan", "description": "Ringkasan laporan per wilayah untuk mitra. Hitungan kecil "
     "disembunyikan agar tidak menunjuk ke satu orang."},
    {"name": "Panduan", "description": "Isi panduan perlindungan diri saat udara memburuk."},
    {"name": "Fasilitas", "description": "Direktori fasilitas kesehatan beserta layanan dan jadwalnya."},
    {"name": "Sistem", "description": "Cek layanan hidup."},
]

app = FastAPI(title="Avela Core API", version="0.2.0", lifespan=lifespan, openapi_tags=TAGS,
              docs_url="/api/swagger", redoc_url=None, openapi_url="/api/openapi.json")
errors.install(app)
# Off unless set: only the Expo web build in development needs CORS; the phone app does not send Origin.
if os.environ.get("AVELA_CORS_ORIGINS"):
    app.add_middleware(CORSMiddleware, allow_origins=os.environ["AVELA_CORS_ORIGINS"].split(","),
                       allow_methods=["*"], allow_headers=["*"])
api = APIRouter(prefix="/api/v1")


class LoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


@app.get("/health", include_in_schema=False)
@app.get("/api/health", tags=["Sistem"])
def health():
    return {"status": "ok"}


@api.post("/auth/login", tags=["Akun"])
def login(body: LoginIn, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT id, password_hash FROM accounts WHERE username = ?", (body.username,)).fetchone()
    if row is None or not verify_password(body.password, row["password_hash"]):
        raise ApiError(401, "INVALID_CREDENTIALS", "Username or password is incorrect.")
    return {"accessToken": issue_token(row["id"]), "tokenType": "bearer"}


class DemoLoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=64)


DEMO_USERNAMES = {username for username, *_ in ACCOUNTS}  # the seeded demo accounts; never uji-mitra


@api.post("/auth/demo", tags=["Akun"])
def demo_login(body: DemoLoginIn, db: sqlite3.Connection = Depends(get_db)):
    """One-tap sign-in for the synthetic demo accounts, for the class demo. Off unless AVELA_DEMO_LOGIN=1."""
    # shortcut: anyone who reaches the API can act as a demo account while this is on; turn it off after grading.
    if os.environ.get("AVELA_DEMO_LOGIN") != "1":
        raise not_found()
    row = db.execute("SELECT id FROM accounts WHERE username = ?", (body.username,)).fetchone()
    if body.username not in DEMO_USERNAMES or row is None:
        raise ApiError(401, "INVALID_CREDENTIALS", "Only the demo accounts sign in without a password.")
    return {"accessToken": issue_token(row["id"]), "tokenType": "bearer"}


@api.get("/me", tags=["Akun"])
def me(account: dict = Depends(current_account)):
    return {"id": account["id"], "username": account["username"], "role": account["role"],
            "displayName": account["display_name"], "facilities": account["facilities"]}


# Tags group the endpoints in the docs sidebar.
api.include_router(care.router, tags=["Laporan gejala"])
api.include_router(results.router, tags=["Hasil pemeriksaan"])
api.include_router(environment.router, tags=["Wilayah dan udara"])
api.include_router(signal.router, tags=["Sinyal kesehatan"])
api.include_router(guidance.router, tags=["Panduan"])
api.include_router(facilities.router, tags=["Fasilitas"])
app.include_router(api)
app.include_router(docs.router)
