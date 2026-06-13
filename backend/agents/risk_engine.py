import json
import os

from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

MODEL = "llama-3.3-70b-versatile"


def _extract_json(text: str) -> dict:
    text = text.strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1:
        json_str = text[first_brace:last_brace + 1]
        return json.loads(json_str)
    raise ValueError("No JSON object found in LLM response")


def _fallback_risk(jira_data: dict, snow_data: dict, email_data: dict) -> dict:
    score = 50
    if snow_data.get("critical", 0) > 0 or snow_data.get("sla_breached"):
        score = 75
    elif len(jira_data.get("blockers", [])) >= 2:
        score = 60
    level = "Critical" if score >= 70 else "High" if score >= 55 else "Medium" if score >= 35 else "Low"
    return {
        "risk_level": level,
        "risk_score": score,
        "reason": "Rule-based fallback: elevated risk from incidents, blockers, or sentiment signals.",
        "recommended_action": "Review sprint blockers, open incidents, and stakeholder emails manually.",
        "risk_factors": [
            {"name": "Incidents", "severity": "high" if snow_data.get("critical") else "medium"},
            {"name": "Sprint blockers", "severity": "high" if len(jira_data.get("blockers", [])) >= 2 else "low"},
            {"name": "Stakeholder sentiment", "severity": "high" if email_data.get("sentiment_score", 0.5) < 0.4 else "low"},
        ],
        "confidence": 0.6,
    }


from datetime import datetime

async def run_risk_engine(jira_data: dict, snow_data: dict, email_data: dict, previous_open_actions: list = None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        fallback = _fallback_risk(jira_data, snow_data, email_data)
        fallback["action_items"] = [
            {"description": "Resolve open ServiceNow incidents immediately", "priority": "High", "due_days": 2},
            {"description": "Review and address sprint blockers with Tech Lead", "priority": "Medium", "due_days": 3}
        ]
        return fallback

    llm = ChatGroq(
        model=MODEL,
        api_key=api_key,
        temperature=0.2,
    )

    prev_actions_str = json.dumps(previous_open_actions or [])
    current_date_str = datetime.now().strftime("%Y-%m-%d")

    prompt = f"""You are a delivery risk analyst. Synthesize the findings from three specialized domain agents (Jira Sprint Analyst, ServiceNow Incident Manager, and Stakeholder Communications Analyst).

Jira Agent Sprint Analysis:
- Summary: {jira_data.get('agent_analysis', 'No analysis details provided.')}
- Critical Findings: {json.dumps(jira_data.get('critical_findings', []))}

ServiceNow Agent Incident Analysis:
- Summary: {snow_data.get('agent_analysis', 'No analysis details provided.')}
- Critical Findings: {json.dumps(snow_data.get('critical_findings', []))}

Email Agent Communications Analysis:
- Summary: {email_data.get('agent_analysis', 'No analysis details provided.')}
- Critical Findings: {json.dumps(email_data.get('critical_findings', []))}

Previous Open Action Items for this project:
{prev_actions_str}

Evaluate these previous action items. If any action item's due date has already passed (the current date is {current_date_str}), flag it or recommend marking it as OVERDUE. 
Additionally, extract 2-4 concrete, actionable mitigation tasks as new "action_items" based on your current analysis findings.

Assess the overall delivery risk. Calculate the final risk score (0-100), risk level (Low, Medium, High, Critical), a clear reason/justification, recommended action plan, specific risk factors (list of {{name, severity}}), your synthesis confidence (0-1), and a list of structured new action items to address the risk.

Return ONLY valid JSON with keys:
"risk_level": "Low/Medium/High/Critical",
"risk_score": 0-100,
"reason": "summary of cross-source synthesis justification",
"recommended_action": "mitigation action recommendations",
"risk_factors": [{{"name": "factor name", "severity": "low/medium/high/critical"}}],
"confidence": 0-1,
"action_items": [{{"description": "Resolve P2 incident - assign to DevOps lead", "priority": "High", "due_days": 2}}]

Return JSON only, no markdown fences or preamble."""

    try:
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        result = _extract_json(content)
        return {
            "risk_level": result.get("risk_level", "Medium"),
            "risk_score": result.get("risk_score", 50),
            "reason": result.get("reason", "Risk assessment completed."),
            "recommended_action": result.get("recommended_action", "Continue monitoring."),
            "risk_factors": result.get("risk_factors", []),
            "confidence": result.get("confidence", 0.85),
            "action_items": result.get("action_items", [
                {"description": "Resolve open incidents - assign to team", "priority": "High", "due_days": 3}
            ]),
        }
    except Exception:
        fallback = _fallback_risk(jira_data, snow_data, email_data)
        fallback["action_items"] = [
            {"description": "Resolve open ServiceNow incidents immediately", "priority": "High", "due_days": 2},
            {"description": "Review and address sprint blockers with Tech Lead", "priority": "Medium", "due_days": 3}
        ]
        return fallback
