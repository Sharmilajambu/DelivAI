from fastapi import APIRouter, Query

router = APIRouter(prefix="/mock", tags=["mock"])

PROJECTS = {
    "BFSI": {
        "jira": {
            "project": "BFSI-Q3",
            "sprint": "Sprint 14",
            "completed_tasks": 18,
            "open_tasks": 7,
            "blockers": ["API integration delayed", "UAT sign-off pending"],
            "velocity": 18,
            "previous_velocity": 24,
            "velocity_history": [28, 26, 24, 22, 18],
            "burndown_remaining": [45, 38, 32, 28, 25, 22, 18, 15, 12, 10, 8, 7],
            "team_members": 12,
            "story_points_committed": 42,
            "story_points_completed": 35,
        },
        "snow": {
            "project": "BFSI",
            "open_incidents": 3,
            "critical": 1,
            "high": 1,
            "medium": 1,
            "sla_breached": True,
            "breach_detail": "P2 incident open for 6 days",
            "incidents": [
                {"id": "INC001234", "priority": "P1", "title": "Payment gateway timeout", "age_days": 2, "status": "In Progress"},
                {"id": "INC001198", "priority": "P2", "title": "Report export failure", "age_days": 6, "status": "Open"},
                {"id": "INC001156", "priority": "P3", "title": "UI label mismatch", "age_days": 1, "status": "Assigned"},
            ],
            "mttr_hours": 4.2,
            "sla_compliance_pct": 87,
        },
        "email": {
            "threads": [
                {"subject": "Module 3 timeline", "from": "Client PM", "snippet": "Client asked for delay on Module 3", "sentiment": "negative", "priority": "high"},
                {"subject": "Resource planning", "from": "Dev Lead", "snippet": "Dev lead flagged resource crunch next week", "sentiment": "negative", "priority": "medium"},
                {"subject": "Sprint demo feedback", "from": "QA Lead", "snippet": "Demo went well, minor fixes needed", "sentiment": "positive", "priority": "low"},
            ],
            "sentiment_score": 0.38,
            "unread_count": 4,
        },
    },
    "Healthcare": {
        "jira": {
            "project": "HC-Portal",
            "sprint": "Sprint 9",
            "completed_tasks": 22,
            "open_tasks": 4,
            "blockers": ["HIPAA audit prep"],
            "velocity": 26,
            "previous_velocity": 25,
            "velocity_history": [20, 22, 23, 25, 26],
            "burndown_remaining": [50, 42, 35, 28, 20, 14, 10, 6, 4],
            "team_members": 8,
            "story_points_committed": 38,
            "story_points_completed": 34,
        },
        "snow": {
            "project": "Healthcare",
            "open_incidents": 1,
            "critical": 0,
            "high": 0,
            "medium": 1,
            "sla_breached": False,
            "breach_detail": None,
            "incidents": [
                {"id": "INC002001", "priority": "P3", "title": "Patient portal slow load", "age_days": 1, "status": "Monitoring"},
            ],
            "mttr_hours": 2.1,
            "sla_compliance_pct": 96,
        },
        "email": {
            "threads": [
                {"subject": "Go-live readiness", "from": "Clinical Sponsor", "snippet": "Team aligned on go-live checklist", "sentiment": "positive", "priority": "medium"},
                {"subject": "Compliance review", "from": "Compliance Officer", "snippet": "HIPAA audit scheduled next week", "sentiment": "neutral", "priority": "high"},
            ],
            "sentiment_score": 0.72,
            "unread_count": 2,
        },
    },
    "Retail": {
        "jira": {
            "project": "RTL-Omni",
            "sprint": "Sprint 21",
            "completed_tasks": 14,
            "open_tasks": 11,
            "blockers": ["POS integration blocked", "Inventory sync failing", "Vendor API change"],
            "velocity": 14,
            "previous_velocity": 20,
            "velocity_history": [22, 20, 19, 18, 14],
            "burndown_remaining": [60, 55, 50, 48, 45, 42, 40, 38, 35, 32, 28, 25, 22, 18, 15, 14, 12, 11],
            "team_members": 15,
            "story_points_committed": 48,
            "story_points_completed": 28,
        },
        "snow": {
            "project": "Retail",
            "open_incidents": 5,
            "critical": 2,
            "high": 2,
            "medium": 1,
            "sla_breached": True,
            "breach_detail": "P1 checkout outage open for 3 hours",
            "incidents": [
                {"id": "INC003100", "priority": "P1", "title": "Checkout outage - EU region", "age_days": 0, "status": "War Room"},
                {"id": "INC003088", "priority": "P1", "title": "Inventory sync failure", "age_days": 1, "status": "In Progress"},
                {"id": "INC003045", "priority": "P2", "title": "Promo code not applying", "age_days": 3, "status": "Open"},
            ],
            "mttr_hours": 6.8,
            "sla_compliance_pct": 72,
        },
        "email": {
            "threads": [
                {"subject": "Black Friday readiness", "from": "VP Operations", "snippet": "Escalation on checkout stability before peak", "sentiment": "negative", "priority": "critical"},
                {"subject": "Vendor escalation", "from": "Integration Lead", "snippet": "Third-party API breaking changes unannounced", "sentiment": "negative", "priority": "high"},
                {"subject": "Store pilot update", "from": "Store Ops", "snippet": "Pilot stores reporting mixed results", "sentiment": "neutral", "priority": "medium"},
            ],
            "sentiment_score": 0.25,
            "unread_count": 7,
        },
    },
}


def get_project_data(project: str = "BFSI") -> dict:
    try:
        from services.db import get_project_config
        return get_project_config(project)
    except Exception:
        return PROJECTS.get(project, PROJECTS["BFSI"])


@router.get("/projects")
async def list_projects():
    try:
        from services.db import get_all_project_configs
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
    return {
        "projects": [
            {"id": k, "name": k, "description": f"{k} engagement delivery data"}
            for k in PROJECTS
        ]
    }


@router.post("/projects/{project}/config")
async def update_project_config(project: str, config: dict):
    from services.db import save_project_config
    save_project_config(project, config)
    return {"status": "success", "project": project}


@router.get("/projects/configs")
async def get_all_configs():
    from services.db import get_all_project_configs
    try:
        configs = get_all_project_configs()
        if configs:
            return configs
    except Exception:
        pass
    return PROJECTS


@router.get("/jira/sprint")
async def get_jira_sprint(project: str = Query(default="BFSI")):
    return get_project_data(project)["jira"]


@router.get("/servicenow/incidents")
async def get_servicenow_incidents(project: str = Query(default="BFSI")):
    return get_project_data(project)["snow"]


@router.get("/email/updates")
async def get_email_updates(project: str = Query(default="BFSI")):
    return get_project_data(project)["email"]

