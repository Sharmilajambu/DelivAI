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


async def run_jira_agent(project: str = "BFSI", goal: str = "") -> dict:
    raw_data = get_project_data(project)["jira"]
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raw_data["agent_analysis"] = "Jira Agent fallback: GROQ_API_KEY is missing. Blockers: " + ", ".join(raw_data.get("blockers", []))
        raw_data["critical_findings"] = ["Blocker: " + b for b in raw_data.get("blockers", [])]
        return raw_data
        
    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=api_key,
        temperature=0.2,
    )
    
    prompt = f"""You are an expert Scrum Master & Jira Analyst. Analyze the following sprint metrics and blockers relative to the Project Manager's Goal.

Project Manager Goal: {goal}

Base Jira Sprint Data:
{json.dumps(raw_data, indent=2)}

Determine if the Project Manager's Goal implies any changes, updates, or resolutions to the current sprint metrics or blockers (for instance: resolving an active blocker, increasing or decreasing velocity, completing open tasks, or adding new tasks/blockers).
Modify the data fields if the goal indicates a state update, or generate minor realistic variations for the report if the goal matches the current state.

Provide your analysis and return the updated fields.
Return ONLY valid JSON with keys:
"completed_tasks": (integer, updated or original value),
"open_tasks": (integer, updated or original value),
"blockers": ["updated list of active blocker strings, empty if all resolved"],
"velocity": (integer, updated or original value),
"previous_velocity": (integer, updated or original value),
"agent_analysis": "your paragraph summary detailing risk factors from the Jira data relative to the goal",
"critical_findings": ["list of specific remaining or new issues found in Jira that directly threaten the goal"]

Return JSON only, no markdown fences or preamble."""

    try:
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        result = _extract_json(content)
        
        # Merge updated values back into raw_data
        for key in ["completed_tasks", "open_tasks", "blockers", "velocity", "previous_velocity"]:
            if key in result:
                raw_data[key] = result[key]
                
        raw_data["agent_analysis"] = result.get("agent_analysis", "Sprint is stable.")
        raw_data["critical_findings"] = result.get("critical_findings", [])
    except Exception as e:
        raw_data["agent_analysis"] = f"Error running JIRA LLM: {str(e)}"
        raw_data["critical_findings"] = []
        
    return raw_data
