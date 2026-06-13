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

async def run_timeline_milestone_agent(goal: str, goal_intel: dict, stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "Timeline & Milestone Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "phases": [],
                "feasibility_score": 50,
                "is_realistic": True
            },
            "plainEnglishSummary": "Timeline decomposition skipped: API key missing.",
            "actionableInsights": ["Configure GROQ_API_KEY to generate project roadmap phases."],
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
    
    prompt = f"""You are the Timeline & Milestone Agent, an expert project scheduler and agile planner.
Decompose the project timeline for achieving the following PM Goal:

PM Goal: "{goal}"
Goal Intelligence Context: {json.dumps(goal_intel, indent=2)}

Tasks:
1. Break down the overall timeline of the goal (e.g. 6 months, 3 months, or 1 year) into logical phases (e.g. Phase 1: Planning, Phase 2: Implementation, Phase 3: Evaluation).
2. For each phase, specify:
   - Phase Name
   - Duration Range (e.g. Month 1-2, Week 1-4, etc.)
   - List of key tasks
   - Owner role responsible
   - Key dependencies
   - Success criteria (definition of done for this phase)
   - Estimated completion percentage (usually 0% for future, but structure it for visualization)
3. Assess the timeline's feasibility as a percentage ("feasibility_score" from 0-100) and flag if the overall timeline is realistic or at risk ("is_realistic" boolean).

Output a single valid JSON block containing:
{{
  "reasoning": "Explain your logic for this phase breakdown and why the timeline is realistic or at risk",
  "output": {{
    "feasibility_score": (integer, 0-100),
    "is_realistic": (boolean),
    "phases": [
      {{
        "name": "Phase Name (e.g. Phase 1: Setup)",
        "duration": "Duration Range (e.g. Month 1-2)",
        "start_month": (float, e.g. 1.0),
        "end_month": (float, e.g. 2.0),
        "completion_pct": (integer, e.g. 0 to 100),
        "tasks": ["Task 1", "Task 2"],
        "owner": "Role Name",
        "dependencies": ["dependency 1", "dependency 2"],
        "success_criteria": "success criteria details..."
      }}
    ]
  }},
  "plainEnglishSummary": "A clear description explaining if the timeline is realistic or tight, and walking the PM through the visual roadmap layout",
  "actionableInsights": ["List of 2-3 specific roadmap dependencies or timeline risks that need immediate attention"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Breaking down timeline into implementation phases..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Assessing timeline feasibility and dependencies..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Timeline & Milestone Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Breaking timeline into phases and assessing execution risks."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Timeline decomposition completed successfully."),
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
            "agentName": "Timeline & Milestone Agent",
            "goalInput": goal,
            "reasoning": f"Error running Timeline & Milestone: {str(e)}",
            "output": {
                "phases": [],
                "feasibility_score": 50,
                "is_realistic": True
            },
            "plainEnglishSummary": f"Error performing timeline assessment: {str(e)}",
            "actionableInsights": ["Double check project timeline dates and try again."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
