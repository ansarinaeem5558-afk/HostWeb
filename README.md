<!-- HERO -->
<div align="center">
  <img src="https://raw.githubusercontent.com/ansarinaeem5558-afk/HostWeb/main/docs/hostweb-banner.svg" alt="HostWeb — From Git to the world" width="100%" />
  <br/><br/>
  <p><strong>Ship confidently. See everything. Keep control.</strong></p>
  <p>A full-stack hosting platform in progress — built around a clean developer experience, transparent deployments, and secure-by-design infrastructure.</p>
  <p>
    <a href="https://github.com/ansarinaeem5558-afk/HostWeb"><img src="https://img.shields.io/badge/status-active%20development-8b70ff?style=for-the-badge&logo=github&logoColor=white" alt="Active development"/></a>
    <img src="https://img.shields.io/badge/license-MIT-42b883?style=for-the-badge" alt="MIT License"/>
    <img src="https://img.shields.io/badge/TypeScript-Next.js-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="Next.js and TypeScript"/>
    <img src="https://img.shields.io/badge/API-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI"/>
  </p>
</div>

---

## ✨ The idea

HostWeb aims to make deploying a project feel as simple as connecting a Git repository. Connect your code, inspect project activity, and — as the deployment engine is built — ship to the web without wrestling with infrastructure.

> **Honest project status:** The dashboard and project registry are being made functional now. A registered repository is not yet a deployed website. Build execution, preview URLs, custom domains, TLS automation, and production isolation are roadmap work.

## 🖥️ Product experience

- **Workspace dashboard** — a focused home for projects and platform activity.
- **Repository registry** — add public GitHub repositories with URL validation, live GitHub API existence/visibility checks, and duplicate protection.
- **Persistent project data** — SQLite-backed API storage for the starter MVP.
- **Responsive interface** — designed for desktop, tablet, and mobile.
- **Clear status language** — connected projects are not mislabeled as live deployments.

## 🧱 Technology

| Layer | Technology |
|---|---|
| Dashboard | Next.js 14, React 18, TypeScript |
| UI | Custom responsive CSS, Lucide icons |
| API | Python, FastAPI, Pydantic |
| MVP storage | SQLite |
| Future queue | Redis |
| Future production database | PostgreSQL |
| Planned build isolation | Disposable containers / microVM workers |

## 🚀 Run locally

### Requirements
- Node.js 20+
- Python 3.11+

### 1. Start the API

```bash
cd apps/api
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API health: http://localhost:8000/health  
Interactive API docs: http://localhost:8000/docs

### 2. Start the dashboard

In a second terminal:

```bash
cd apps/web
npm install
```

Create `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Then run:

```bash
npm run dev
```

Open http://localhost:3000.

### Option: Docker Compose

From the repository root:

```bash
docker compose up --build
```

Then open http://localhost:3000. The API is at http://localhost:8000 and SQLite data is stored in a named Docker volume.

## 🔌 API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| GET | `/api/projects` | List registered projects |
| GET | `/api/repositories/verify?repository_url=...` | Verify a public GitHub repository and read its default branch/description |
| POST | `/api/projects` | Register a GitHub repository URL (the dashboard verifies public visibility first; API registration itself validates URL syntax) |
| DELETE | `/api/projects/{id}` | Remove a registered project |

Example request:

```bash
curl -X POST http://localhost:8000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"repository_url":"https://github.com/vercel/next.js"}'
```

## 🗺️ Roadmap

- [x] Premium responsive dashboard foundation
- [x] FastAPI service and health endpoint
- [x] SQLite-backed repository registry connected to dashboard
- [ ] GitHub OAuth with least-privilege permissions
- [ ] Webhook signature verification
- [ ] Deployment records, build queue, and streaming logs
- [ ] Isolated build workers with CPU, memory, time, and network limits
- [ ] Preview URLs and deployment history
- [ ] Custom domains and automated HTTPS
- [ ] Usage metering, quotas, and abuse prevention

## 🔐 Security principles

HostWeb must never execute untrusted repository code inside the API server. Real builds need disposable, strongly isolated workers; strict CPU, memory, disk, time, and network controls; short-lived credentials; secret redaction; webhook signature checks; and automatic cleanup. Never commit API keys, tokens, or passwords.

## 🤝 Contributing

Issues and thoughtful pull requests are welcome. Please describe the problem, expected behavior, and how you tested the change.

## 📄 License

MIT — see [LICENSE](LICENSE).

<div align="center">
  <sub>Made for builders. Built one reliable layer at a time.</sub>
</div>
