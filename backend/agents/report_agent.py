import json
import os

from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

MODEL = "llama-3.3-70b-versatile"


def _fallback_report(goal: str, jira_data: dict, snow_data: dict, email_data: dict, risk: dict, health: dict, attachments: list = None) -> str:
    blockers = jira_data.get("blockers", [])
    incidents = snow_data.get("incidents", [])
    
    # Format attachments if present
    att_section = ""
    if attachments:
        att_section = "\n\n---\n\n## Attached PM Reference Data\n"
        for att in attachments:
            fname = att.get("filename", "reference.txt")
            fcontent = att.get("content", "")
            snippet = fcontent[:300] + "..." if len(fcontent) > 300 else fcontent
            att_section += f"- **{fname}**:\n  > {snippet}\n"

    return f"""# Delivery Intelligence Report
**Project Goal:** {goal}
**Generated:** {__import__('datetime').datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}

---

## Executive Summary
Overall delivery health is **{health.get('grade', 'At Risk')}** with a computed score of **{health.get('score', 65)}/100**.
Risk level is classified as **{risk.get('risk_level', 'Medium')}** (Risk Score: {risk.get('risk_score', 50)}/100).

{risk.get('reason', 'Multi-source analysis indicates elevated delivery risk requiring PM attention.')}

---

## Sprint Status
- **Sprint Velocity:** {jira_data.get('velocity', 'N/A')} pts (Previous: {jira_data.get('previous_velocity', 'N/A')} pts)
- **Completed Tasks:** {jira_data.get('completed_tasks', 'N/A')} / {(jira_data.get('completed_tasks', 0) + jira_data.get('open_tasks', 0))} total
- **Active Blockers ({len(blockers)}):** {', '.join(blockers) if blockers else 'None — sprint is unblocked'}
- **Story Points Committed:** {jira_data.get('story_points_committed', 'N/A')}
- **Story Points Completed:** {jira_data.get('story_points_completed', 'N/A')}

---

## Incident Summary
- **Open Incidents:** {snow_data.get('open_incidents', 0)} (Critical: {snow_data.get('critical', 0)}, High: {snow_data.get('high', 0)})
- **SLA Status:** {'⚠️ BREACHED — ' + str(snow_data.get('breach_detail', '')) if snow_data.get('sla_breached') else '✅ Compliant'}
- **SLA Compliance:** {snow_data.get('sla_compliance_pct', 'N/A')}%
- **MTTR:** {snow_data.get('mttr_hours', 'N/A')} hours
{"".join([f"  - [{i.get('priority')}] {i.get('title')} — {i.get('status')} ({i.get('age_days', 0)} days old)" + chr(10) for i in incidents])}

---

## Stakeholder Communications
- **Sentiment Index:** {round(email_data.get('sentiment_score', 0.5) * 100)}% ({"Positive" if email_data.get('sentiment_score', 0.5) > 0.65 else "Neutral" if email_data.get('sentiment_score', 0.5) > 0.45 else "Negative"})
- **Unread Threads:** {email_data.get('unread_count', 0)}

---

## Risk Assessment
**Risk Level:** {risk.get('risk_level', 'Medium')} | **Confidence:** {round(risk.get('confidence', 0.7) * 100)}%

{risk.get('reason', 'Risk assessment based on sprint, incident, and communication data.')}

**Risk Factors:**
{chr(10).join(['- ' + f.get('name', '') + ' (' + f.get('severity', '').upper() + ')' for f in risk.get('risk_factors', [])])}

---

## Recommended Actions
{risk.get('recommended_action', 'Escalate blocker resolution and review SLA compliance with ops team.')}

---

## Delivery Health Score
**Score:** {health.get('score', 65)}/100 — **Grade: {health.get('grade', 'At Risk')}**

**Contributing Factors:**
{chr(10).join(['- ' + f.get('factor', '') + ': ' + str(f.get('impact', 0)) + ' pts — ' + f.get('detail', '') for f in health.get('factors', [])])}{att_section}"""


async def run_report_agent(
    goal: str,
    jira_data: dict,
    snow_data: dict,
    email_data: dict,
    risk_data: dict,
    health_data: dict,
    attachments: list = None,
) -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return _fallback_report(goal, jira_data, snow_data, email_data, risk_data, health_data, attachments)

    llm = ChatGroq(
        model=MODEL,
        api_key=api_key,
        temperature=0.3,
    )

    blockers = jira_data.get("blockers", [])
    incidents = snow_data.get("incidents", [])
    risk_factors = risk_data.get("risk_factors", [])
    health_factors = health_data.get("factors", [])

    attachments_str = ""
    if attachments:
        attachments_str = "\n=== PM ATTACHED DOCUMENTS & EMAILS ===\n"
        for att in attachments:
            attachments_str += f"\nFile: {att.get('filename')}\nContent:\n{att.get('content')}\n"

    prompt = f"""You are a senior delivery programme manager writing an authoritative, data-rich executive status report.

PM Goal: {goal}
{attachments_str}

=== JIRA SPRINT DATA ===
Sprint: {jira_data.get('sprint', 'Current Sprint')}
Velocity: {jira_data.get('velocity')} pts (Previous: {jira_data.get('previous_velocity')} pts)
Completed Tasks: {jira_data.get('completed_tasks')} / {jira_data.get('completed_tasks', 0) + jira_data.get('open_tasks', 0)} total
Active Blockers: {blockers}
Story Points Committed: {jira_data.get('story_points_committed')}
Story Points Completed: {jira_data.get('story_points_completed')}
Agent Analysis: {jira_data.get('agent_analysis', '')}
Critical Findings: {jira_data.get('critical_findings', [])}

=== SERVICENOW INCIDENTS ===
Open: {snow_data.get('open_incidents')}, Critical: {snow_data.get('critical')}, High: {snow_data.get('high')}
SLA Breached: {snow_data.get('sla_breached')}, Compliance: {snow_data.get('sla_compliance_pct')}%
MTTR: {snow_data.get('mttr_hours')} hours
Incidents: {json.dumps(incidents)}
Agent Analysis: {snow_data.get('agent_analysis', '')}
Critical Findings: {snow_data.get('critical_findings', [])}

=== STAKEHOLDER COMMUNICATIONS ===
Sentiment Score: {snow_data.get('sentiment_score', email_data.get('sentiment_score'))}/1.0
Unread: {email_data.get('unread_count')} threads
Agent Analysis: {email_data.get('agent_analysis', '')}
Critical Findings: {email_data.get('critical_findings', [])}

=== RISK ASSESSMENT ===
Risk Level: {risk_data.get('risk_level')} | Score: {risk_data.get('risk_score')}/100 | Confidence: {risk_data.get('confidence')}
Reason: {risk_data.get('reason')}
Recommended Action: {risk_data.get('recommended_action')}
Risk Factors: {json.dumps(risk_factors)}

=== COMPUTED HEALTH SCORE ===
Score: {health_data.get('score')}/100 | Grade: {health_data.get('grade')}
Health Factors: {json.dumps(health_factors)}

Generate a comprehensive executive-ready markdown report with these sections:
1. **Executive Summary** — 3-4 sentences on delivery health, risk level, and key finding
2. **Sprint Status & Velocity Analysis** — velocity trends, burndown, blockers (list each by name), story point completion rate
3. **Incident & SLA Management** — incident breakdown by severity, SLA status, MTTR assessment, resolution timeline
4. **Stakeholder Communications Analysis** — sentiment trend, key email escalations, relationship risk
5. **Cross-Source Risk Assessment** — synthesized risk with factor weights, confidence, and justification
6. **Recommended Action Plan** — prioritised, numbered list of concrete next steps with owner suggestions
7. **Delivery Health Score** — use the computed score of {health_data.get('score')}/100, explain each contributing factor

Make each section data-rich with specific numbers. Use markdown tables where appropriate. Write executive-quality prose. Make sure you integrate details and findings from the attached reference documents/emails directly into the appropriate sections of the report.
Return markdown only — no preamble."""

    try:
        response = await llm.ainvoke(prompt)
        return response.content.strip()
    except Exception:
        return _fallback_report(goal, jira_data, snow_data, email_data, risk_data, health_data, attachments)

