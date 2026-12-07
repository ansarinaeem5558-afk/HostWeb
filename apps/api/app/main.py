from datetime import datetime, timezone
from urllib.parse import urlparse
from uuid import uuid4
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

app = FastAPI(title="HostWeb API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_credentials=True, allow_methods=["GET","POST"], allow_headers=["*"])
projects: dict[str, dict] = {}

class ProjectCreate(BaseModel):
    repository_url: HttpUrl
    name: str | None = None

@app.get("/health")
def health():
    return {"status":"ok","service":"hostweb-api","timestamp":datetime.now(timezone.utc).isoformat()}

@app.get("/api/projects")
def list_projects():
    return {"items":list(projects.values()),"total":len(projects)}

@app.post("/api/projects", status_code=201)
def create_project(payload: ProjectCreate):
    parsed=urlparse(str(payload.repository_url))
    if parsed.hostname not in {"github.com","www.github.com"}:
        raise HTTPException(status_code=400, detail="Only GitHub repository URLs are supported.")
    parts=[p for p in parsed.path.split("/") if p]
    if len(parts)!=2 or any(p in {".",".."} for p in parts):
        raise HTTPException(status_code=400, detail="Expected https://github.com/owner/repository")
    owner, repo=parts
    name=payload.name or repo.removesuffix(".git")
    project={"id":str(uuid4()),"name":name,"repository_url":f"https://github.com/{owner}/{repo.removesuffix('.git')}","status":"queued","created_at":datetime.now(timezone.utc).isoformat()}
    projects[project["id"]]=project
    return project
