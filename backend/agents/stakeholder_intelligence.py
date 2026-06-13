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

async def run_stakeholder_intelligence_agent(goal: str, goal_intel: dict, stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "Stakeholder Intelligence Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "stakeholders": [],
                "overall_sentiment_score": 0.5
            },
            "plainEnglishSummary": "Stakeholder intelligence skipped: API key missing.",
            "actionableInsights": ["Configure GROQ_API_KEY to map project stakeholders."],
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
    
    prompt = f"""You are the Stakeholder Intelligence Agent, an expert in corporate communications and stakeholder management.
Map the key stakeholders and draft a communications plan for achieving the following PM Goal:

PM Goal: "{goal}"
Goal Intelligence Context: {json.dumps(goal_intel, indent=2)}

Tasks:
1. Identify 4-6 primary stakeholder roles or groups relative to this goal.
2. For each stakeholder:
   - Name/Role (e.g. OR Nurse Lead, Hospital Quality Inspector, Surgical Department Chair)
   - Influence Score (1 to 10 scale of power/influence over the goal)
   - Interest Score (1 to 10 scale of interest/engagement in the goal)
   - Communication Plan (what they need to hear, how frequently, and through what channel)
   - Alignment Sentiment (High, Medium, Low alignment with the goal)
3. Calculate an overall average sentiment score (float between 0.0 and 1.0) based on alignment levels.

Output a single valid JSON block containing:
{{
  "reasoning": "Outline your stakeholder identification and categorization logic",
  "output": {{
    "overall_sentiment_score": (float, 0.0 to 1.0),
    "stakeholders": [
      {{
        "role": "Stakeholder Role",
        "influence": (integer, 1-10),
        "interest": (integer, 1-10),
        "alignment": "High/Medium/Low",
        "communication_plan": {{
          "message": "Key message details...",
          "frequency": "Weekly/Monthly/Bi-weekly",
          "channel": "Email/Meeting/Newsletter/Audit Report"
        }}
      }}
    ]
  }},
  "plainEnglishSummary": "A clear, concise paragraph explaining: 'Here is your stakeholder map, who you need to communicate with most urgently, and how to handle them'",
  "actionableInsights": ["List of 2-3 specific stakeholder outreach tips to secure alignment early"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Mapping stakeholders by influence and interest..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Calculating stakeholder alignment sentiment..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Stakeholder Intelligence Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Mapping stakeholder interest/influence matrices and alignment levels."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Stakeholder communications mapping completed successfully."),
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
            "agentName": "Stakeholder Intelligence Agent",
            "goalInput": goal,
            "reasoning": f"Error running Stakeholder Intelligence: {str(e)}",
            "output": {
                "stakeholders": [],
                "overall_sentiment_score": 0.5
            },
            "plainEnglishSummary": f"Error performing stakeholder assessment: {str(e)}",
            "actionableInsights": ["Validate inputs and try again."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
