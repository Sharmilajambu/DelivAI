import os
import json
from datetime import datetime, timezone
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

def _extract_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        nl = text.find("\n")
        if nl != -1:
            text = text[nl:]
        if text.endswith("```"):
            text = text[:-3]
    text = text.strip()
    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1:
        json_str = text[first_brace:last_brace + 1]
        return json.loads(json_str)
    raise ValueError("No JSON object found in LLM response")

async def run_kpi_metrics_agent(goal: str, goal_intel: dict, stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "KPI & Metrics Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "kpis": [],
                "completeness_score": 50
            },
            "plainEnglishSummary": "KPI derivation skipped: API key missing.",
            "actionableInsights": ["Configure GROQ_API_KEY to derive goal-specific KPIs."],
            "confidence": 0.5,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": result})
        return result

    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        api_key=api_key,
        temperature=0.2,
    )
    
    prompt = f"""You are the KPI & Metrics Agent, a metrics design specialist.
Derive 5-8 goal-specific, highly measurable KPIs based on the PM Goal:

PM Goal: "{goal}"
Goal Intelligence Context: {json.dumps(goal_intel, indent=2)}

For each KPI:
1. Specify a name and a description.
2. Outline baseline assumptions (what is the current state?).
3. Detail target value (what does success look like?).
4. Define the measurement method (how is it calculated/audited?).
5. Establish frequency of tracking (daily, weekly, monthly, quarterly).
6. Give a plain English example of it in practice.

Additionally, assess the "completeness_score" (integer, 0-100) representing how comprehensive these KPIs are in capturing all dimensions of success for the goal.

Output a single valid JSON block containing:
{{
  "reasoning": "Explain the logic you used to identify and structure these KPIs",
  "output": {{
    "completeness_score": (integer, 0-100),
    "kpis": [
      {{
        "name": "KPI Name",
        "description": "KPI Description...",
        "baseline": "baseline assumption...",
        "target": "target value...",
        "method": "measurement method details...",
        "frequency": "Weekly/Monthly/etc.",
        "example": "Simple example..."
      }}
    ]
  }},
  "plainEnglishSummary": "A clear, plain-English summary explaining what these KPIs mean, why they were chosen, and how the PM should read them",
  "actionableInsights": ["List of 2-3 practical tips on how the PM can start measuring these metrics today"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Deriving measurable KPIs from goal semantics..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Calculating KPI completeness score..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "KPI & Metrics Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Deriving measurable KPIs and tracking intervals."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Goal KPIs derived successfully."),
            "actionableInsights": result.get("actionableInsights", []),
            "confidence": result.get("confidence", 0.9),
            "timestamp": timestamp,
            "tokensUsed": len(content.split()) // 2 + len(prompt.split()) // 2
        }
        
        if stream_callback:
            await stream_callback({"type": "complete", "data": final_result})
        
        return final_result
    except Exception as e:
        error_result = {
            "agentName": "KPI & Metrics Agent",
            "goalInput": goal,
            "reasoning": f"Error running KPI & Metrics: {str(e)}",
            "output": {
                "kpis": [],
                "completeness_score": 50
            },
            "plainEnglishSummary": f"Error performing KPI assessment: {str(e)}",
            "actionableInsights": ["Review systems settings and retry."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
