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


async def run_email_agent(project: str = "BFSI", goal: str = "") -> dict:
    raw_data = get_project_data(project)["email"]
    
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raw_data["agent_analysis"] = "Email Agent fallback: GROQ_API_KEY is missing. Sentiment: " + str(raw_data.get("sentiment_score", 0.5))
        raw_data["critical_findings"] = ["Concern: Resource crunch flagged by Dev Lead" if project == "BFSI" else "Concern: Vendor API changes" if project == "Retail" else "Concern: HIPAA compliance prep"]
        return raw_data
        
    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=api_key,
        temperature=0.2,
    )
    
    prompt = f"""You are an expert Stakeholder Communications Analyst. Analyze the following email threads, snippets, and unread count metrics relative to the Project Manager's Goal.

Project Manager Goal: {goal}

Base Email Communications Data:
{json.dumps(raw_data, indent=2)}

Determine if the Project Manager's Goal implies any changes, updates, or resolutions to the current Email sentiment or unread threads (for instance: resolving client concerns, scheduling successful alignment demos, mitigating resource crunches, or adjusting sentiment values dynamically).

Provide your analysis and return the updated fields.
Return ONLY valid JSON with keys:
"sentiment_score": (float between 0.0 and 1.0, updated or original value),
"unread_count": (integer, updated or original value),
"threads": [
  (updated list of email threads with sentiment and snippets reflecting the updated state)
],
"agent_analysis": "your paragraph summary detailing risk factors from the email communications relative to the goal",
"critical_findings": ["list of specific emails or stakeholder concerns that directly threaten the goal"]

Return JSON only, no markdown fences or preamble."""

    try:
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        result = _extract_json(content)
        
        # Merge updated values back into raw_data
        for key in ["sentiment_score", "unread_count", "threads"]:
            if key in result:
                raw_data[key] = result[key]
                
        raw_data["agent_analysis"] = result.get("agent_analysis", "Communications show positive alignment.")
        raw_data["critical_findings"] = result.get("critical_findings", [])
    except Exception as e:
        raw_data["agent_analysis"] = f"Error running Email LLM: {str(e)}"
        raw_data["critical_findings"] = []
        
    return raw_data
