import os
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from uuid import uuid4

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl, Field

ROOT = Path(__file__).resolve().parents[2]
DB_PATH = Path(os.getenv("HOSTWEB_DB_PATH", str(ROOT / "hostweb.sqlite3")))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="HostWeb API",
    description="Project registry API for the HostWeb deployment platform.",
    version="0.2.0",
)

origins = os.getenv("HOSTWEB_CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def connect():
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    with closing(connect()) as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                repository_url TEXT NOT NULL UNIQUE,
                owner TEXT NOT NULL,
                repository TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'connected',
                created_at TEXT NOT NULL
            )
        """)
        db.commit()


init_db()


class ProjectCreate(BaseModel):
    repository_url: HttpUrl
    name: str | None = Field(default=None, min_length=1, max_length=80)


def serialize(row):
    return {key: row[key] for key in row.keys()}


def parse_github_url(value: str):
    parsed = urlparse(value)
    if parsed.scheme != "https" or parsed.hostname not in {"github.com", "www.github.com"}:
        raise HTTPException(status_code=400, detail="Use an HTTPS GitHub repository URL.")
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise HTTPException(status_code=400, detail="Repository URL must not contain credentials or query parameters.")
    parts = [part for part in parsed.path.strip("/").split("/") if part]
    if len(parts) != 2 or any(part in {".", ".."} for part in parts):
        raise HTTPException(status_code=400, detail="Expected https://github.com/owner/repository")
    owner, repository = parts
    repository = repository.removesuffix(".git")
    if not owner or not repository:
        raise HTTPException(status_code=400, detail="GitHub owner and repository are required.")
    canonical = f"https://github.com/{owner}/{repository}"
    return owner, repository, canonical


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "hostweb-api",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/projects")
def list_projects():
    with closing(connect()) as db:
        rows = db.execute("SELECT * FROM projects ORDER BY created_at DESC").fetchall()
    return {"items": [serialize(row) for row in rows], "total": len(rows)}


@app.post("/api/projects", status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate):
    owner, repository, canonical = parse_github_url(str(payload.repository_url))
    project_name = payload.name or repository
    project = {
        "id": str(uuid4()),
        "name": project_name,
        "repository_url": canonical,
        "owner": owner,
        "repository": repository,
        "status": "connected",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        with closing(connect()) as db:
            db.execute(
                """INSERT INTO projects
                   (id, name, repository_url, owner, repository, status, created_at)
                   VALUES (:id, :name, :repository_url, :owner, :repository, :status, :created_at)""",
                project,
            )
            db.commit()
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="This repository is already in your workspace.")
    return project


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: str):
    with closing(connect()) as db:
        cursor = db.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        db.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Project not found.")
    return {"deleted": True, "id": project_id}


@app.get("/api/repositories/verify")
def verify_repository(repository_url: HttpUrl):
    """Verify that a GitHub repository exists and is publicly readable."""
    owner, repository, canonical = parse_github_url(str(repository_url))
    import httpx

    try:
        response = httpx.get(
            f"https://api.github.com/repos/{owner}/{repository}",
            headers={
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "HostWeb-Repository-Checker",
            },
            timeout=8.0,
            follow_redirects=False,
        )
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="GitHub could not be reached. Please try again.")

    if response.status_code == 404:
        raise HTTPException(status_code=404, detail="Repository not found or not publicly accessible.")
    if response.status_code in {403, 429}:
        raise HTTPException(status_code=503, detail="GitHub API rate limit reached. Please retry shortly.")
    if response.status_code != 200:
        raise HTTPException(status_code=502, detail="GitHub returned an unexpected response.")

    data = response.json()
    if data.get("private"):
        raise HTTPException(status_code=403, detail="Private repositories require GitHub sign-in, which is not enabled yet.")
    return {
        "valid": True,
        "repository_url": canonical,
        "full_name": data.get("full_name", f"{owner}/{repository}"),
        "default_branch": data.get("default_branch"),
        "description": data.get("description"),
        "visibility": data.get("visibility", "public"),
    }
