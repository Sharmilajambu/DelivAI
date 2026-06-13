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

async def run_risk_analysis_agent(goal: str, goal_intel: dict, stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "Risk Analysis Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "risk_score": 50,
                "risk_level": "Medium",
                "risks": []
            },
            "plainEnglishSummary": "Risk Analysis could not run because the API key is not configured.",
            "actionableInsights": ["Configure GROQ_API_KEY to run risk engine."],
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
    
    prompt = f"""You are the Risk Analysis Agent, an expert in project risk management.
Analyze the risks associated with achieving the following PM Goal:

PM Goal: "{goal}"
Goal Intelligence Context: {json.dumps(goal_intel, indent=2)}

Identify and evaluate potential risks across these categories:
- Technical
- Process
- Human
- Compliance
- Timeline

For each identified risk:
1. Describe the risk in detail.
2. Specify the category.
3. Assign Likelihood (High, Medium, Low).
4. Assign Impact (High, Medium, Low).
5. Suggest a concrete Mitigation Strategy.

Formulate an overall "risk_score" (integer, 0-100 where 0 is no risk and 100 is critical risk) and "risk_level" (Low, Medium, High, Critical).

Output a single valid JSON block containing:
{{
  "reasoning": "Outline your expert risk assessment logic here",
  "output": {{
    "risk_score": (integer, 0-100),
    "risk_level": "Low/Medium/High/Critical",
    "risks": [
      {{
        "description": "Risk description...",
        "category": "Technical/Process/Human/Compliance/Timeline",
        "likelihood": "High/Medium/Low",
        "impact": "High/Medium/Low",
        "mitigation": "Mitigation strategy details..."
      }}
    ]
  }},
  "plainEnglishSummary": "A concise paragraph explaining to a non-technical PM: 'Here are the top 3 risks to your goal and how to handle them'",
  "actionableInsights": ["List of 2-3 immediate action items the PM must initiate to mitigate these risks"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Scanning risk patterns across Technical, Process, Human, Compliance, and Timeline categories..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Evaluating risk likelihood and impact scores..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Risk Analysis Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Scanning risk categories and evaluating exposure."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Risk assessment completed successfully."),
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
            "agentName": "Risk Analysis Agent",
            "goalInput": goal,
            "reasoning": f"Error running Risk Analysis: {str(e)}",
            "output": {
                "risk_score": 50,
                "risk_level": "Medium",
                "risks": []
            },
            "plainEnglishSummary": f"Error performing risk assessment: {str(e)}",
            "actionableInsights": ["Examine system configurations and try again."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
