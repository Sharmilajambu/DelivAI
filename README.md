# DelivAI v3.0 (PRO)

DelivAI is an advanced multi-agent delivery intelligence platform designed to audit and manage delivery risk. It turns a Project Manager's goal into a structured executive report, supported by real-time WebSocket telemetry, interactive dashboards, editable scenario variables, and a RAG-based AI project delivery assistant.

**Built for Capgemini Exceller AgentifAI Buildathon 2026**

---

## 🛠️ Architecture & Multi-Agent Design

DelivAI v3.0 features a distributed agent architecture that processes data hierarchically:

```mermaid
graph TD
    User([Project Manager]) -->|1. Submit Goal / Custom Config| Frontend[React/Next.js Dashboard]
    Frontend -->|2. HTTP POST /run-agent| API[FastAPI Backend]
    API -->|3. Spawn Async Pipeline| Supervisor[Supervisor Agent]
    
    subgraph Multi-Agent Intelligence Pipeline
        Supervisor -->|4. Trigger with Goal| JiraAgent[Jira Agent (LLM + SQL Config)]
        Supervisor -->|4. Trigger with Goal| ServiceNowAgent[ServiceNow Agent (LLM + SQL Config)]
        Supervisor -->|4. Trigger with Goal| EmailAgent[Email Agent (LLM + SQL Config)]
        
        JiraAgent -->|Jira Analysis| RiskEngine[Risk Engine (Cross-Source Synthesis)]
        ServiceNowAgent -->|ServiceNow Analysis| RiskEngine
        EmailAgent -->|Email Analysis| RiskEngine
        
        RiskEngine -->|Risk Profile| ReportGen[Report Generator]
      end
    
    API <-->|Read/Write Run & Configs| DB[(SQLite Database)]
    API <-->|Real-time Updates| WSS[WebSockets Manager]
    WSS <-->|Push Events & Logs| Frontend
    
    Frontend <-->|5. Chat with Report / tasks/id/chat| ChatAgent[RAG Chat Agent (Groq LLM)]
```

### 1. The 6-Agent AI Pipeline
1.  **🎯 Supervisor Agent**: Orchestrates the sequential pipeline, posts status updates to WebSockets, handles error routing, and coordinates intermediate outputs.
2.  **📋 Jira Analyst**: Uses `llama3-70b-8192` to analyze sprint velocity history, completed vs committed story points, and sprint blockers specifically in light of the PM's target goal.
3.  **🛡️ ServiceNow Specialist**: Analyzes open incidents, ticket severities (P1/P2/P3), MTTR, and SLA breaches. Assesses potential delays caused by live operational issues.
4.  **✉️ Communications Analyst**: Audits stakeholder email threads and unread messages. Computes a client sentiment index and flags specific stakeholder concerns.
5.  **⚡ Risk Synthesis Engine**: Performs cross-source correlation analysis. Evaluates how JIRA blockers correlate with ServiceNow incident MTTR and Email concerns, synthesizing a final risk score (0-100), severity level, and specific risk factors.
6.  **📊 Report Composer**: Translates the structural metrics, domain findings, and risk details into a comprehensive, executive-ready markdown status report.

---

## ✨ Features in v3.0

*   **True LLM Agent Reasoning**: Unlike v2.0 which used mock agent data, every agent in v3.0 performs LLM analysis using Groq to evaluate domain metrics against the goal.
*   **Persistent SQLite DB Storage**: Runs, analytics, and editable mock variables are persisted in a local `delivai.db` SQLite database.
*   **Dynamic Simulation Control Panel**: Adjust JIRA task completions, ServiceNow incident load, or stakeholder sentiment in the UI. Save to DB and re-run the pipeline to observe how the AI health score and risks recalculate.
*   **Interactive AI Delivery Assistant (RAG Chat)**: A live chat drawer linked directly to your active run. Ask: *"What are the steps to mitigate the payment gateway blocker?"* or *"Who is assigned to critical incidents?"*.
*   **Mitigation Action Item Tracker**: The platform automatically extracts warnings and actionable recommendations into a checklist where PMs can check off items, assign them to team members, and trace progress.
*   **Premium Glassmorphic Design**: Clean UI featuring Google Fonts `Outfit`, rich dark gradients, layout transitions, status telemetry indicators, and interactive Recharts graphs.

---

## 💾 Database Schema

The SQLite database (`delivai.db`) implements two persistent tables:

### 1. `tasks`
Stores pipeline run telemetry, intermediate agent thoughts, and final compositions.
*   `task_id` (TEXT PRIMARY KEY) - Unique UUID
*   `status` (TEXT) - running, completed, approved, rejected, failed
*   `goal` (TEXT) - User target PM goal
*   `project` (TEXT) - BFSI, Healthcare, Retail
*   `priority` (TEXT) - low, normal, high, critical
*   `risk_level` (TEXT) - Low, Medium, High, Critical
*   `health_score` (INTEGER) - 0-100 Delivery Health
*   `created_at` / `completed_at` (TEXT) - Timestamps
*   `duration_seconds` (REAL) - Execution speed
*   `report` (TEXT) - Compiled Markdown report
*   `steps` / `risk_details` / `metrics` / `agent_outputs` / `events` (TEXT) - JSON payloads

### 2. `project_configs`
Stores editable project metrics for BFSI, Healthcare, and Retail.
*   `project` (TEXT PRIMARY KEY) - BFSI, Healthcare, Retail
*   `configuration` (TEXT) - JSON dict containing `jira`, `snow`, and `email` variables.

---

## 🚀 Quick Start

### 1. Configure Keys
Set your `GROQ_API_KEY` in `backend/.env`.

### 2. Run Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
SQLite database `delivai.db` is initialized and seeded on startup automatically.

### 3. Run Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## 🌐 API Reference

| Method | Path | Description |
|--------|------|-------------|
| **POST** | `/run-agent` | Spawns background pipeline run |
| **GET** | `/status/{task_id}` | Telemetry status of active run |
| **WS** | `/ws/{task_id}` | Real-time WebSocket event broadcaster |
| **GET** | `/tasks` | Lists historic run summaries from SQLite |
| **GET** | `/analytics` | Dynamic run aggregation dashboard statistics |
| **POST** | `/report/{task_id}/chat` | RAG delivery chat query endpoint |
| **GET** | `/mock/projects/configs` | Fetch all project configuration metrics |
| **POST** | `/mock/projects/{project}/config` | Update project mock configuration in DB |
| **GET** | `/report/{task_id}/download` | Download markdown report |
| **POST** | `/report/approve` | Submit comment and approve |
| **POST** | `/report/reject` | Submit reason and reject |
