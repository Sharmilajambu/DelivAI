import os
import json
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from mock_apis.mock_data import get_project_data

load_dotenv()

def _extract_json(text: str) -> dict:
    text = text.strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1:
        json_str = text[first_brace:last_brace + 1]
        return json.loads(json_str)
    raise ValueError("No JSON object found in LLM response")


async def run_snow_agent(project: str = "BFSI", goal: str = "") -> dict:
    raw_data = get_project_data(project)["snow"]
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raw_data["agent_analysis"] = "ServiceNow Agent fallback: GROQ_API_KEY is missing. Open incidents: " + str(raw_data.get("open_incidents", 0))
        raw_data["critical_findings"] = ["Incident: " + inc["title"] for inc in raw_data.get("incidents", []) if inc.get("priority") == "P1"]
        return raw_data
        
    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=api_key,
        temperature=0.2,
    )
    
    prompt = f"""You are an expert ServiceNow Incident Manager. Analyze the following incident tickets, SLA compliance, and MTTR metrics relative to the Project Manager's Goal.

Project Manager Goal: {goal}

Base ServiceNow Data:
{json.dumps(raw_data, indent=2)}

Determine if the Project Manager's Goal implies any changes, updates, or resolutions to the current ServiceNow metrics or incidents (for instance: resolving a critical incident, resolving SLA breaches, reducing incident load, or generating minor realistic adjustments for the report).

Provide your analysis and return the updated fields.
Return ONLY valid JSON with keys:
"open_incidents": (integer, updated or original value),
"critical": (integer, updated or original value),
"high": (integer, updated or original value),
"medium": (integer, updated or original value),
"sla_breached": (boolean, updated or original value),
"breach_detail": (string, updated or original value or null),
"sla_compliance_pct": (integer, updated or original value),
"incidents": [
  (updated list of incident dicts, e.g. status changed to 'Resolved' or removed if completed)
],
"agent_analysis": "your paragraph summary detailing risk factors from the ServiceNow data relative to the goal",
"critical_findings": ["list of specific incidents or SLA issues that directly threaten the goal"]

Return JSON only, no markdown fences or preamble."""

    try:
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        result = _extract_json(content)
        
        # Merge updated values back into raw_data
        for key in ["open_incidents", "critical", "high", "medium", "sla_breached", "breach_detail", "incidents", "sla_compliance_pct"]:
            if key in result:
                raw_data[key] = result[key]
                
        raw_data["agent_analysis"] = result.get("agent_analysis", "No severe incidents affecting goal.")
        raw_data["critical_findings"] = result.get("critical_findings", [])
    except Exception as e:
        raw_data["agent_analysis"] = f"Error running ServiceNow LLM: {str(e)}"
        raw_data["critical_findings"] = []
        
    return raw_data
