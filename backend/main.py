# DelivAI Backend Startup
import os
import asyncio
import json
import uuid
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response, StreamingResponse
from pydantic import BaseModel

from agents.supervisor import run_pipeline, set_broadcast, task_store
from mock_apis.mock_data import router as mock_router
from models.schemas import (
    AnalyticsResponse,
    ApproveRequest,
    GoalRequest,
    RejectRequest,
    TaskStatus,
    TaskSummary,
)
from services.websocket_manager import ws_manager
from services.auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_active_user,
    verify_token
)
from services.db import (
    get_user_by_email,
    create_user,
    get_all_users,
    update_user_status
)

load_dotenv()

app = FastAPI(title="DelivAI", version="2.0.0", description="Advanced 6-agent delivery intelligence pipeline")

class LoginRequest(BaseModel):
    email: str
    password: str

class CreateUserRequest(BaseModel):
    name: str
    email: str
    password: str
    project_name: str

class DeactivateUserRequest(BaseModel):
    email: str

def get_current_user_from_header(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    try:
        scheme, token = authorization.split(" ")
        if scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Invalid authorization scheme")
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid authorization header format")
    
    return get_current_active_user(token)

def require_pm(current_user: dict = Depends(get_current_user_from_header)):
    if current_user["role"] != "pm":
        raise HTTPException(status_code=403, detail="Access denied: PM role required")
    return current_user

def require_admin(current_user: dict = Depends(get_current_user_from_header)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Access denied: Admin role required")
    return current_user

@app.post("/login")
async def login(request: LoginRequest):
    user = get_user_by_email(request.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    if not user.get("is_active"):
        raise HTTPException(status_code=401, detail="User account is deactivated")
        
    token = create_access_token({"email": user["email"], "role": user["role"]})
    return {
        "token": token,
        "user": {
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "project_name": user["project_name"]
        }
    }

@app.post("/admin/create-user")
async def admin_create_user(request: CreateUserRequest, current_user: dict = Depends(require_admin)):
    existing = get_user_by_email(request.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already in use")
        
    hashed = hash_password(request.password)
    try:
        new_user = create_user(
            name=request.name,
            email=request.email,
            password_hash=hashed,
            project_name=request.project_name,
            role="pm"
        )
        return {
            "status": "success",
            "user": {
                "id": new_user["id"],
                "name": new_user["name"],
                "email": new_user["email"],
                "project_name": new_user["project_name"],
                "role": new_user["role"],
                "is_active": new_user["is_active"]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create user: {str(e)}")

@app.get("/admin/users")
async def admin_list_users(current_user: dict = Depends(require_admin)):
    try:
        users = get_all_users()
        return {"users": users}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list users: {str(e)}")

@app.post("/admin/deactivate-user")
async def admin_deactivate_user(request: DeactivateUserRequest, current_user: dict = Depends(require_admin)):
    user = get_user_by_email(request.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user["role"] == "admin":
        raise HTTPException(status_code=400, detail="Cannot deactivate admin accounts")
        
    new_status = not bool(user["is_active"])
    updated = update_user_status(request.email, new_status)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update user status")
        
    return {
        "status": "success",
        "email": request.email,
        "is_active": int(new_status)
    }


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mock_router)


@app.on_event("startup")
def startup_event():
    from services.db import db_init
    db_init()


async def _broadcast_task(task_id: str, _data: dict | None = None):
    if _data is None:
        from services.db import get_task
        _data = get_task(task_id)
    if _data:
        await ws_manager.broadcast(task_id, {"type": "task_update", "data": _data})


set_broadcast(_broadcast_task)


def _build_task_status(task: dict) -> TaskStatus:
    return TaskStatus(
        task_id=task["task_id"],
        status=task["status"],
        steps=task["steps"],
        report=task.get("report"),
        risk_level=task.get("risk_level"),
        health_score=task.get("health_score"),
        goal=task.get("goal"),
        project=task.get("project"),
        risk_details=task.get("risk_details"),
        metrics=task.get("metrics"),
        agent_outputs=task.get("agent_outputs"),
        events=task.get("events"),
        created_at=task.get("created_at"),
        completed_at=task.get("completed_at"),
        duration_seconds=task.get("duration_seconds"),
        error=task.get("error"),
    )


from typing import List

class JiraTask(BaseModel):
    task_name: str
    assignee: str
    status: str
    story_points: Optional[int] = 0

class Incident(BaseModel):
    incident_id: str
    description: str
    severity: str
    status: str

class RunRequest(BaseModel):
    prompt: str
    jira_tasks: Optional[List[JiraTask]] = None
    incidents: Optional[List[Incident]] = None
    emails: Optional[str] = ""

class ExportPdfRequest(BaseModel):
    sprint_summary: str
    incident_summary: str
    email_highlights: str
    risk_level: str
    health_score: int
    full_report: str
    project_name: str

MOCK_JIRA = {
    "BFSI": [
        {"task_name": "OAuth 2.5 Security Upgrade", "assignee": "Sarah Jenkins", "status": "Done", "story_points": 5},
        {"task_name": "Payment Gateway Timeout Fix", "assignee": "Rajesh Kumar", "status": "Blocked", "story_points": 8},
        {"task_name": "PDF Report Export Utility", "assignee": "Alice Smith", "status": "In Progress", "story_points": 3},
        {"task_name": "Database Migration Script", "assignee": "Bob Johnson", "status": "Done", "story_points": 2},
        {"task_name": "UAT Sign-off Preparation", "assignee": "Charlie Brown", "status": "To Do", "story_points": 5}
    ],
    "Healthcare": [
        {"task_name": "HIPAA Audit Prep Checklist", "assignee": "Sarah Jenkins", "status": "Blocked", "story_points": 8},
        {"task_name": "Patient Portal Login Upgrade", "assignee": "Alice Smith", "status": "Done", "story_points": 5},
        {"task_name": "DB Slow Query Optimizations", "assignee": "Bob Johnson", "status": "In Progress", "story_points": 3},
        {"task_name": "Billing API Integration", "assignee": "Rajesh Kumar", "status": "Done", "story_points": 5}
    ],
    "Retail": [
        {"task_name": "Checkout Outage War Room Actions", "assignee": "Sarah Jenkins", "status": "In Progress", "story_points": 8},
        {"task_name": "POS Integration Sync Delay", "assignee": "Rajesh Kumar", "status": "Blocked", "story_points": 5},
        {"task_name": "Inventory Database Sync Scripts", "assignee": "Alice Smith", "status": "Done", "story_points": 5},
        {"task_name": "Black Friday Load Testing", "assignee": "Bob Johnson", "status": "To Do", "story_points": 8}
    ]
}

MOCK_INCIDENTS = {
    "BFSI": [
        {"incident_id": "INC001234", "description": "Payment gateway timeout", "severity": "P1", "status": "In Progress"},
        {"incident_id": "INC001198", "description": "Report export failure", "severity": "P2", "status": "Open"},
        {"incident_id": "INC001156", "description": "UI label mismatch", "severity": "P3", "status": "Resolved"}
    ],
    "Healthcare": [
        {"incident_id": "INC002001", "description": "Patient portal slow load", "severity": "P3", "status": "In Progress"}
    ],
    "Retail": [
        {"incident_id": "INC003100", "description": "Checkout outage - EU region", "severity": "P1", "status": "Open"},
        {"incident_id": "INC003088", "description": "Inventory sync failure", "severity": "P1", "status": "In Progress"}
    ]
}

MOCK_EMAILS = {
    "BFSI": "From: Client PM <pm@client.com>\nSubject: Module 3 Timeline Delay\nWe are concerned about the timeline of Module 3. Can we delay the demo?\n\nFrom: Dev Lead <devlead@internal.com>\nSubject: Resource planning\nWe have a resource crunch next week due to unexpected sick leaves.\n\nFrom: QA Lead <qalead@internal.com>\nSubject: Sprint demo feedback\nThe demo went well, but some minor fixes are needed on the landing page.",
    "Healthcare": "From: Clinical Sponsor <sponsor@hospital.org>\nSubject: Go-live readiness\nOur team is aligned on the go-live checklist. Let's proceed.\n\nFrom: Compliance Officer <compliance@hospital.org>\nSubject: Compliance audit\nThe HIPAA compliance audit is scheduled for next Tuesday.",
    "Retail": "From: VP Operations <vp@retail.com>\nSubject: Black Friday stability concerns\nWe must ensure checkout stability before the peak sales start.\n\nFrom: Integration Lead <lead@retail.com>\nSubject: Third-party API changes\nThe vendor changed their POS endpoint without notice, breaking sync."
}

def get_simulated_data(prompt: str) -> str:
    prompt_lower = prompt.lower()
    if any(k in prompt_lower for k in ["health", "portal", "medical", "patient", "clinic"]):
        return "Healthcare"
    elif any(k in prompt_lower for k in ["retail", "store", "omni", "commerce", "checkout"]):
        return "Retail"
    else:
        return "BFSI"

async def run_jira_agent_api(jira_tasks: List[JiraTask], prompt: str) -> str:
    total_tasks = len(jira_tasks)
    done_tasks = sum(1 for t in jira_tasks if t.status == "Done")
    blocked_tasks = [t.task_name for t in jira_tasks if t.status == "Blocked"]
    completion_pct = round((done_tasks / total_tasks * 100), 1) if total_tasks > 0 else 0.0
    
    total_points = sum(t.story_points or 0 for t in jira_tasks)
    completed_points = sum(t.story_points or 0 for t in jira_tasks if t.status == "Done")
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return f"Jira Sprint Analysis: Sprint contains {total_tasks} total tasks with {done_tasks} completed and {len(blocked_tasks)} blocked. Completion rate is {completion_pct}% by task count and {completed_points}/{total_points} story points. Blocked tasks: {', '.join(blocked_tasks) or 'None'}. Current velocity is tracking at {completed_points} story points."

    from langchain_groq import ChatGroq
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.2)
        tasks_json = json.dumps([t.dict() for t in jira_tasks], indent=2)
        llm_prompt = f"""You are a specialized Jira Sprint Agent. Analyze the following sprint tasks relative to the overall goal:
Goal: "{prompt}"
Tasks:
{tasks_json}

Summary metrics calculated:
- Total Tasks: {total_tasks}
- Completed Tasks: {done_tasks}
- Blocked Tasks Count: {len(blocked_tasks)} (List: {blocked_tasks})
- Task Completion Rate: {completion_pct}%
- Story Points: {completed_points} completed out of {total_points} committed.

Provide a concise, professional analysis (1 paragraph) summarizing the sprint progress, team velocity, and specifically highlighting any blocked tasks and how they impact delivery.
Do not write JSON, write plain professional prose. Do not include headers or preamble.
"""
        response = await llm.ainvoke(llm_prompt)
        return response.content.strip()
    except Exception as e:
        return f"Jira Sprint Analysis: Sprint contains {total_tasks} tasks with {done_tasks} completed and {len(blocked_tasks)} blocked. Completion rate is {completion_pct}% ({completed_points}/{total_points} story points). Blocked tasks: {', '.join(blocked_tasks) or 'None'}. (LLM analysis failed: {str(e)})"

async def run_snow_agent_api(incidents: List[Incident], prompt: str) -> str:
    total_incidents = len(incidents)
    open_incidents = sum(1 for i in incidents if i.status != "Resolved")
    critical_incidents = [i.description for i in incidents if i.severity == "P1"]
    high_incidents = [i.description for i in incidents if i.severity == "P2"]
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return f"ServiceNow Incident Analysis: {open_incidents} open incidents out of {total_incidents} total. There are {len(critical_incidents)} critical P1 incidents and {len(high_incidents)} high P2 incidents currently active. Critical items: {', '.join(critical_incidents) or 'None'}."

    from langchain_groq import ChatGroq
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.2)
        incidents_json = json.dumps([i.dict() for i in incidents], indent=2)
        llm_prompt = f"""You are a specialized ServiceNow Incident Agent. Analyze the following incident tickets relative to the overall goal:
Goal: "{prompt}"
Incidents:
{incidents_json}

Provide a concise, professional analysis (1 paragraph) summarizing open vs resolved incidents, highlighting critical P1/P2 tickets, and describing the severity of the operational impact on delivery.
Do not write JSON, write plain professional prose. Do not include headers or preamble.
"""
        response = await llm.ainvoke(llm_prompt)
        return response.content.strip()
    except Exception as e:
        return f"ServiceNow Incident Analysis: {open_incidents} open incidents out of {total_incidents} total. Active critical P1/P2 items: {', '.join(critical_incidents + high_incidents) or 'None'}. (LLM analysis failed: {str(e)})"

async def run_email_agent_api(emails: str, prompt: str) -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return f"Email & Communications Highlights: Client and internal email communications indicate team alignment with minor concerns regarding timeline and resource constraints. Key highlight: {emails[:150]}..."

    from langchain_groq import ChatGroq
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.2)
        llm_prompt = f"""You are a specialized Communications Analysis Agent. Analyze the following communications/emails relative to the overall goal:
Goal: "{prompt}"
Emails:
\"\"\"{emails}\"\"\"

Provide a concise, professional analysis (1 paragraph) extracting key highlights, customer tone/sentiment, escalations, and action items mentioned in the emails.
Do not write JSON, write plain professional prose. Do not include headers or preamble.
"""
        response = await llm.ainvoke(llm_prompt)
        return response.content.strip()
    except Exception as e:
        return f"Email & Communications Highlights: Client communications analyzed. Key highlights: {emails[:150]}... (LLM analysis failed: {str(e)})"

async def run_risk_engine_api(sprint_summary: str, incident_summary: str, email_highlights: str) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        score = 80
        if "P1" in incident_summary or "critical" in incident_summary.lower():
            score -= 30
        if "blocked" in sprint_summary.lower() or "blocker" in sprint_summary.lower():
            score -= 15
        if "escalation" in email_highlights.lower() or "concerned" in email_highlights.lower():
            score -= 10
        score = max(10, score)
        level = "CRITICAL" if score < 40 else "HIGH" if score < 65 else "MEDIUM" if score < 85 else "LOW"
        return {"health_score": score, "risk_level": level}

    from langchain_groq import ChatGroq
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.2)
        llm_prompt = f"""You are the Risk Engine Agent. Synthesize the following agent analysis summaries and determine:
1. Overall Delivery Health Score (integer from 0 to 100, where 100 is completely healthy and 0 is severe failure risk)
2. Risk Level (LOW, MEDIUM, HIGH, or CRITICAL)

Summaries:
Jira Sprint: {sprint_summary}
ServiceNow Incident: {incident_summary}
Emails/Communications: {email_highlights}

Return ONLY a valid JSON block containing:
{{
  "health_score": (integer),
  "risk_level": "LOW/MEDIUM/HIGH/CRITICAL"
}}
Do not write any markdown formatting, preamble, or explanations. Just the raw JSON block.
"""
        response = await llm.ainvoke(llm_prompt)
        content = response.content.strip()
        first_brace = content.find("{")
        last_brace = content.rfind("}")
        if first_brace != -1 and last_brace != -1:
            json_str = content[first_brace:last_brace + 1]
            result = json.loads(json_str)
            return {
                "health_score": int(result.get("health_score", 70)),
                "risk_level": result.get("risk_level", "MEDIUM").upper()
            }
        raise ValueError("JSON not found")
    except Exception as e:
        score = 65
        if "P1" in incident_summary: score -= 20
        if "blocked" in sprint_summary: score -= 15
        score = max(0, score)
        level = "HIGH" if score < 60 else "MEDIUM"
        return {"health_score": score, "risk_level": level}

async def run_report_generator_api(prompt: str, sprint_summary: str, incident_summary: str, email_highlights: str, risk_level: str, health_score: int, project_name: str) -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return f"""# PM Executive Report - {project_name}
**Date:** {datetime.now().strftime("%Y-%m-%d")}
**Overall Health Score:** {health_score}/100 — **{risk_level} RISK**

## 1. Executive Summary
This report synthesizes sprint tasks, active incidents, and stakeholder communications to assess delivery health for the goal: "{prompt}".

## 2. Sprint Tasks (Jira) Analysis
{sprint_summary}

## 3. Incident Summary (ServiceNow)
{incident_summary}

## 4. Emails & Communication Highlights
{email_highlights}

## 5. Strategic Recommendations
- Manually review all blocked sprint tasks and assign coordinators.
- Resolve open high-priority incidents.
- Maintain regular demo schedules with stakeholders to restore confidence.
"""

    from langchain_groq import ChatGroq
    try:
        llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=api_key, temperature=0.2)
        llm_prompt = f"""You are the Report Generator Agent. Compose a highly professional, comprehensive executive report based on the following synthesized details:

Project: {project_name}
Goal: "{prompt}"
Delivery Health Score: {health_score}/100
Risk Level: {risk_level}

Jira Tasks Analysis:
{sprint_summary}

ServiceNow Incidents Analysis:
{incident_summary}

Communications Highlights:
{email_highlights}

Draft a detailed, executive-ready report in Markdown format. The report should look premium, structure the findings clearly, and conclude with concrete operational mitigations for the project team.
Do not write any JSON or preamble. Just return the raw Markdown document starting with `# DelivAI Executive Audit Report`.
"""
        response = await llm.ainvoke(llm_prompt)
        return response.content.strip()
    except Exception as e:
        return f"""# DelivAI Executive Audit Report — {project_name}
**Date:** {datetime.now().strftime("%Y-%m-%d")}
**Overall Health Score:** {health_score}/100 — **{risk_level} RISK**

## 1. Executive Summary
A professional synthesis of the project state relative to goal: "{prompt}".

## 2. Sprint Tasks (Jira) Analysis
{sprint_summary}

## 3. Incident Summary (ServiceNow)
{incident_summary}

## 4. Emails & Communication Highlights
{email_highlights}
"""

@app.post("/api/run")
async def run_api(request: RunRequest, current_user: dict = Depends(require_pm)):
    try:
        project_type = get_simulated_data(request.prompt)
        project_name = f"{project_type} Engagement"
        
        jira_tasks = request.jira_tasks or []
        incidents = request.incidents or []
        emails = request.emails or ""
        
        # If empty, use realistic mock data
        if not jira_tasks:
            jira_tasks = [JiraTask(**t) for t in MOCK_JIRA[project_type]]
        if not incidents:
            incidents = [Incident(**i) for i in MOCK_INCIDENTS[project_type]]
        if not emails.strip():
            emails = MOCK_EMAILS[project_type]
            
        # Run agent functions in sequence
        sprint_summary = await run_jira_agent_api(jira_tasks, request.prompt)
        incident_summary = await run_snow_agent_api(incidents, request.prompt)
        email_highlights = await run_email_agent_api(emails, request.prompt)
        
        risk_data = await run_risk_engine_api(sprint_summary, incident_summary, email_highlights)
        health_score = risk_data["health_score"]
        risk_level = risk_data["risk_level"]
        
        full_report = await run_report_generator_api(
            request.prompt, sprint_summary, incident_summary, email_highlights, risk_level, health_score, project_name
        )
        
        return {
            "sprint_summary": sprint_summary,
            "incident_summary": incident_summary,
            "email_highlights": email_highlights,
            "risk_level": risk_level,
            "health_score": health_score,
            "full_report": full_report,
            "project_name": project_name
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pipeline execution failed: {str(e)}")

@app.post("/api/export-pdf")
async def export_pdf(request: ExportPdfRequest, current_user: dict = Depends(require_pm)):
    try:
        from services.pdf_generator import markdown_to_pdf_bytes
        from datetime import datetime
        
        project_name = request.project_name
        health_score = request.health_score
        risk_level = request.risk_level.upper()
        sprint_summary = request.sprint_summary
        incident_summary = request.incident_summary
        email_highlights = request.email_highlights
        full_report = request.full_report
        
        current_date = datetime.now().strftime("%Y-%m-%d")
        
        md_content = f"""# DelivAI Executive Delivery Report
**Project:** {project_name} | **Date:** {current_date}

## Delivery Health Score Assessment
### **{health_score}/100 — {risk_level} RISK**

## Sprint Summary
{sprint_summary}

## Incident Summary
{incident_summary}

## Email Highlights
{email_highlights}

## Risk Score Details
The project is currently assessed at a Delivery Health Score of **{health_score}/100** indicating a **{risk_level}** risk profile.

## Full Report Details
{full_report}
"""
        title = f"DelivAI Audit: {project_name}"
        pdf_bytes = markdown_to_pdf_bytes(md_content, title=title)
        
        safe_project_name = "".join(c for c in project_name if c.isalnum() or c in ("-", "_")).strip()
        filename = f"DelivAI_Report_{safe_project_name}_{current_date}.pdf"
        
        return Response(
            content=pdf_bytes,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Content-Type": "application/pdf"
            },
            media_type="application/pdf"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")


@app.get("/health")
async def health():
    from services.db import get_all_tasks
    tasks = get_all_tasks()
    active_count = sum(1 for t in tasks if t["status"] == "running")
    return {
        "status": "ok",
        "version": "2.0.0",
        "active_tasks": active_count,
        "total_tasks": len(tasks),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/projects")
async def get_projects(current_user: dict = Depends(require_pm)):
    from services.db import get_all_project_configs
    try:
        configs = get_all_project_configs()
        if configs:
            return {
                "projects": [
                    {"id": k, "name": k, "description": f"{k} engagement delivery data"}
                    for k in configs.keys()
                ]
            }
    except Exception:
        pass

    from mock_apis.mock_data import PROJECTS
    return {
        "projects": [
            {"id": k, "name": k, "description": f"{k} engagement delivery data"}
            for k in PROJECTS
        ]
    }


@app.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics(current_user: dict = Depends(require_pm)):
    from services.db import get_all_tasks
    tasks = get_all_tasks()
    completed = [t for t in tasks if t["status"] in ("completed", "approved", "rejected")]
    scores = [t["health_score"] for t in completed if t.get("health_score") is not None]
    risk_dist: dict[str, int] = {}
    for t in tasks:
        rl = t.get("risk_level")
        if rl:
            risk_dist[rl] = risk_dist.get(rl, 0) + 1

    return AnalyticsResponse(
        total_runs=len(tasks),
        completed=len([t for t in tasks if t["status"] == "completed"]),
        approved=len([t for t in tasks if t["status"] == "approved"]),
        rejected=len([t for t in tasks if t["status"] == "rejected"]),
        failed=len([t for t in tasks if t["status"] == "failed"]),
        avg_health_score=round(sum(scores) / len(scores), 1) if scores else None,
        risk_distribution=risk_dist,
    )


@app.get("/tasks", response_model=list[TaskSummary])
async def list_tasks(limit: int = 20, current_user: dict = Depends(require_pm)):
    from services.db import list_tasks as db_list_tasks
    tasks = db_list_tasks(limit)
    return [
        TaskSummary(
            task_id=t["task_id"],
            goal=t.get("goal", ""),
            project=t.get("project", "BFSI"),
            status=t["status"],
            risk_level=t.get("risk_level"),
            health_score=t.get("health_score"),
            created_at=t.get("created_at"),
        )
        for t in tasks
    ]


@app.post("/run-agent")
async def run_agent(request: GoalRequest, background_tasks: BackgroundTasks, current_user: dict = Depends(require_pm)):
    try:
        if not request.goal or len(request.goal.strip()) < 10:
            raise HTTPException(status_code=400, detail="Goal must be at least 10 characters long")

        if not request.project:
            raise HTTPException(status_code=400, detail="Project must be specified")

        task_id = str(uuid.uuid4())
        background_tasks.add_task(
            run_pipeline, task_id, request.goal, request.project, request.priority, request.attachments, request.previous_open_actions
        )
        return {"task_id": task_id, "project": request.project}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initialize pipeline: {str(e)}")


@app.get("/status/{task_id}", response_model=TaskStatus)
async def get_status(task_id: str, current_user: dict = Depends(require_pm)):
    try:
        from services.db import get_task
        task = get_task(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        return _build_task_status(task)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve task status: {str(e)}")


class ActionUpdate(BaseModel):
    completed: Optional[bool] = None
    assignee: Optional[str] = None


@app.get("/tasks/{task_id}/actions")
async def get_task_actions(task_id: str, current_user: dict = Depends(require_pm)):
    from services.db import get_action_items
    return get_action_items(task_id)


@app.put("/tasks/{task_id}/actions/{item_id}")
async def update_task_action(task_id: str, item_id: str, payload: ActionUpdate, current_user: dict = Depends(require_pm)):
    from services.db import update_action_item
    updates = {}
    if payload.completed is not None:
        updates["completed"] = payload.completed
    if payload.assignee is not None:
        updates["assignee"] = payload.assignee

    updated = update_action_item(task_id, item_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail="Action item not found")
    return updated


@app.get("/report/{task_id}/download")
async def download_report(task_id: str, format: str = "md", current_user: dict = Depends(require_pm)):
    try:
        from services.db import get_task
        task = get_task(task_id)
        if not task or not task.get("report"):
            raise HTTPException(status_code=404, detail="Report not found")

        if format.lower() == "pdf":
            from services.pdf_generator import markdown_to_pdf_bytes
            title = f"DelivAI Executive Audit: {task.get('project', 'BFSI')} Engagement"
            try:
                pdf_bytes = markdown_to_pdf_bytes(task["report"], title=title)
                filename = f"delivai-report-{task_id[:8]}.pdf"
                return Response(
                    content=pdf_bytes,
                    headers={"Content-Disposition": f'attachment; filename="{filename}"'},
                    media_type="application/pdf",
                )
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"PDF Generation failed: {str(e)}")

        filename = f"delivai-report-{task_id[:8]}.md"
        return PlainTextResponse(
            content=task["report"],
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
            media_type="text/markdown",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to download report: {str(e)}")


@app.post("/report/approve")
async def approve_report(request: ApproveRequest, current_user: dict = Depends(require_pm)):
    try:
        from services.db import get_task, save_task
        task = get_task(request.task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        task["status"] = "approved"
        task["approval_comment"] = request.comment
        if "events" not in task or task["events"] is None:
            task["events"] = []
        task["events"].append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": f"Report approved{f': {request.comment}' if request.comment else ''}",
            "level": "success",
        })
        save_task(request.task_id, task)
        await _broadcast_task(request.task_id)
        return {"status": "approved", "task_id": request.task_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to approve report: {str(e)}")


@app.post("/report/reject")
async def reject_report(request: RejectRequest, current_user: dict = Depends(require_pm)):
    try:
        from services.db import get_task, save_task
        task = get_task(request.task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        task["status"] = "rejected"
        task["rejection_reason"] = request.reason
        if "events" not in task or task["events"] is None:
            task["events"] = []
        task["events"].append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": f"Report rejected{f': {request.reason}' if request.reason else ''}",
            "level": "warning",
        })
        save_task(request.task_id, task)
        await _broadcast_task(request.task_id)
        return {"status": "rejected", "task_id": request.task_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to reject report: {str(e)}")


class ChatRequest(BaseModel):
    message: str


@app.get("/report/{task_id}/chat")
async def get_chat_history_endpoint(task_id: str, current_user: dict = Depends(require_pm)):
    from services.db import get_task, get_chat_history
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    history = get_chat_history(task_id)
    return {"messages": history}


@app.post("/report/{task_id}/chat")
async def chat_with_report(task_id: str, request: ChatRequest, current_user: dict = Depends(require_pm)):
    from services.db import get_task, get_chat_history, save_chat_message
    from services.rag import generate_rag_response

    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    history = get_chat_history(task_id, limit=6)

    try:
        result = await generate_rag_response(task, request.message, history=history)
        save_chat_message(task_id, "user", request.message)
        save_chat_message(task_id, "assistant", result["response"], citations=result["citations"])
        return {
            "response": result["response"],
            "citations": result["citations"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM RAG Error: {str(e)}")


@app.websocket("/ws/{task_id}")
async def websocket_endpoint(websocket: WebSocket, task_id: str):
    token = websocket.query_params.get("token")
    if not token:
        await websocket.close(code=4003)
        return
    try:
        payload = verify_token(token)
        email = payload.get("email")
        from services.db import get_user_by_email
        user = get_user_by_email(email)
        if not user or not user.get("is_active") or user.get("role") != "pm":
            await websocket.close(code=4003)
            return
    except Exception:
        await websocket.close(code=4003)
        return

    from services.db import get_task
    await ws_manager.connect(task_id, websocket)
    task = get_task(task_id)
    if task:
        try:
            await websocket.send_json({
                "type": "task_update",
                "data": task,
            })
        except Exception:
            ws_manager.disconnect(task_id, websocket)
            return
    try:
        while True:
            await websocket.receive_text()
    except (WebSocketDisconnect, Exception):
        ws_manager.disconnect(task_id, websocket)


@app.get("/stream/{task_id}")
async def stream_agent_output(task_id: str, current_user: dict = Depends(require_pm)):
    """SSE endpoint for real-time agent output streaming."""
    from services.db import get_task

    async def event_generator():
        task = get_task(task_id)
        if not task:
            yield f"data: {json.dumps({'type': 'error', 'message': 'Task not found'})}\n\n"
            return

        yield f"data: {json.dumps({'type': 'task_update', 'data': task})}\n\n"

        last_step_count = 0
        while task["status"] == "running":
            await asyncio.sleep(0.5)
            task = get_task(task_id)
            if not task:
                break

            current_step_count = sum(1 for step in task.get("steps", []) if step["status"] in ("completed", "failed"))
            if current_step_count > last_step_count:
                agent_outputs = task.get("agent_outputs", {})
                steps = task.get("steps", [])

                agent_key_map = {
                    "Supervisor": "supervisor",
                    "Goal Intelligence Agent": "goal_intelligence",
                    "Risk Analysis Agent": "risk_analysis",
                    "KPI & Metrics Agent": "kpi_metrics",
                    "Timeline & Milestone Agent": "timeline_milestone",
                    "Stakeholder Intelligence Agent": "stakeholder_intelligence",
                    "Report Generator": "report_generator",
                }

                for step in steps:
                    if step["status"] in ("completed", "failed"):
                        agent_key = agent_key_map.get(step["name"])
                        if agent_key and agent_key in agent_outputs:
                            yield f"data: {json.dumps({'type': 'agent_complete', 'agent': agent_key, 'data': agent_outputs[agent_key]})}\n\n"

                last_step_count = current_step_count

            yield f"data: {json.dumps({'type': 'progress', 'data': task})}\n\n"

        task = get_task(task_id)
        if task:
            yield f"data: {json.dumps({'type': 'complete', 'data': task})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )