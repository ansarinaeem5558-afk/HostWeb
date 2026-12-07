# HostWeb

A modern deployment-platform starter with a premium dashboard UI and a FastAPI foundation.

## Current status
The dashboard is an interactive UI prototype. Adding a repository currently creates a local preview entry; it does **not** clone, build, or host code yet. The API supports basic GitHub URL registration in temporary in-memory storage.

## Stack
- Web: Next.js App Router, React, TypeScript
- API: FastAPI, Python
- Planned: PostgreSQL, Redis, isolated build workers

## Run locally
```bash
cd apps/web && npm install && npm run dev
```
Open http://localhost:3000.

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Roadmap
1. GitHub OAuth and repository permissions
2. Persistent projects and deployment records
3. Webhook-driven build queue
4. Disposable isolated build workers with strict CPU, memory, time, and network limits
5. Logs, preview URLs, domains, and TLS
6. Usage quotas and abuse prevention

## Security
Never execute arbitrary repository code inside the API process. Real builds require isolated workers or microVMs, least privilege, resource limits, controlled networking, secret redaction, and cleanup. Never put access tokens in frontend code or commit secrets.
