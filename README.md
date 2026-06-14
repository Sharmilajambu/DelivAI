# DelivAI
### Agentic Delivery Intelligence Platform
**Built for Capgemini Exceller AgentifAI Buildathon 2026**

🌐 **Live Demo:** https://delivai-frontend.onrender.com

---

## What is DelivAI?

Every morning, a Project Manager at Capgemini spends 3-4 hours manually checking Jira, ServiceNow, and emails just to write one status report.

**DelivAI does it in 30 seconds.**

The PM types one sentence:
> *"Prepare Q3 status report for the BFSI engagement"*

Six AI agents run automatically, analyze everything, and generate a full professional report with a Delivery Health Score. The PM reviews and clicks Approve.

---

## Demo Scenario

**Priya** is a Project Manager at Capgemini handling the HDFC Bank project. It's Monday morning. She needs a status report by 9 AM.

She opens DelivAI, types one sentence, and gets this:

> Sprint is 75% done. 1 critical incident open. Project is **HIGH RISK** — velocity dropped. Recommend escalating resource issue.
> **Delivery Health Score: 62/100**

Total time: **30 seconds.**

---

## How It Works
PM types goal

↓

Supervisor Agent

(understands the goal, orchestrates the pipeline)

↓

┌─────────────────────────┐

Jira Agent  ServiceNow  Email Agent

(tasks)     Agent       (emails)

(incidents)

└─────────────────────────┘

↓

Risk Engine

(computes Delivery Health Score 0-100)

↓

Report Generator

(writes full executive report)

↓

PM sees report → Approves or Rejects

---

## The 6 Agents

| Agent | What It Does |
|-------|-------------|
| Supervisor Agent | Reads the PM's goal and orchestrates all agents in sequence |
| Jira Agent | Analyzes sprint tasks — completed, blocked, velocity |
| ServiceNow Agent | Checks open incidents, severity, SLA breaches |
| Email Agent | Reads client communications, flags escalations |
| Risk Engine | Cross-analyzes all data, computes Health Score (0-100) |
| Report Generator | Writes the full executive status report |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.11, FastAPI, LangChain, LangGraph |
| LLM | Groq API — llama3-70b-8192 |
| Frontend | React, Next.js |
| Auth | JWT, bcrypt, Role-based access (Admin / PM) |
| PDF Export | ReportLab |
| Deployment | Render (Backend + Frontend) |

---

## Authentication

DelivAI follows enterprise security — no self-registration.

- **Delivery Head (Admin)** logs in at `/admin/login` and creates PM accounts
- **Project Manager** logs in at `/login` with credentials provided by Admin
- All routes are JWT protected with role verification

**Demo credentials:**
- Admin: `admin@delivai.com` / `Admin@123` → `/admin/login`
- PM: `pm@delivai.com` / `PM@123` → `/login`

---

## Local Setup

**Backend**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | Login for Admin and PM |
| POST | `/admin/create-user` | Admin creates PM account |
| POST | `/api/run` | Run the 6-agent pipeline |
| POST | `/api/export-pdf` | Download report as PDF |
| GET | `/health` | Health check |
| POST | `/report/approve` | Approve generated report |
| POST | `/report/reject` | Reject generated report |

---

## Team — The Igniters

Built by **The Igniters** for Capgemini Exceller AgentifAI Buildathon 2026

- Seeni PriyaMani C — Team Lead
- Sharmila J — Frontend
- Sameeha Anvar Ali — Backend
- Thirumalini J — Orchestration
- Vaishali R — Data Engineering
