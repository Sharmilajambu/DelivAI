import os
import json
from datetime import datetime, timezone
from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

def _extract_json(text: str) -> dict:
    text = text.strip()
    # Remove markdown code block wraps if present
    if text.startswith("```"):
        # find first newline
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

async def run_goal_intelligence_agent(goal: str, project: str = "Healthcare", stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "Goal Intelligence Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "domain": project,
                "goal_type": "Quality Improvement",
                "goal_health_score": 50,
                "specificity": 50,
                "measurability": 50,
                "feasibility": 50,
                "clarity": 50,
                "reason": "Missing API configuration.",
                "stakeholders": ["PM"],
                "constraints": [],
                "dependencies": []
            },
            "plainEnglishSummary": "Goal Intelligence could not run fully because the API key is not configured.",
            "actionableInsights": ["Configure GROQ_API_KEY to run goal analysis."],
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
    
    prompt = f"""You are the Goal Intelligence Agent, part of an advanced AI PM Assistant.
Your task is to analyze the following goal entered by the Project Manager (PM):

Goal: "{goal}"
Project Area Context: {project}

Deconstruct the goal and output a structured JSON analysis.
Evaluate the goal's health across four dimensions (0-100 scale):
1. Specificity (how precise are the objectives and scope?)
2. Measurability (is there a clear, quantifiable metric?)
3. Feasibility (is this target realistic within the stated constraints and timeline?)
4. Clarity (is it simple to understand without jargon or ambiguity?)

Calculate a Goal Health Score as the average of these 4 metrics.

Provide your output as a single valid JSON block containing:
{{
  "reasoning": "Detail your reasoning process step-by-step in analyzing this goal",
  "output": {{
    "domain": "Healthcare/IT/Retail/etc.",
    "goal_type": "Reduction/Improvement/Compliance/Delivery/etc.",
    "goal_health_score": (integer, average of the 4 dimensions below),
    "specificity": (integer, 0-100),
    "measurability": (integer, 0-100),
    "feasibility": (integer, 0-100),
    "clarity": (integer, 0-100),
    "reason": "Explanation of why the goal is strong or weak (e.g. 'Your goal is strong because... but...')",
    "stakeholders": ["list", "of", "stakeholder", "roles"],
    "constraints": ["list", "of", "constraints"],
    "dependencies": ["list", "of", "dependencies"]
  }},
  "plainEnglishSummary": "Explain in plain English for a non-technical PM what your analysis means, detailing the goal's strengths and weaknesses",
  "actionableInsights": ["list of 2-3 immediate concrete insights to improve or support this goal"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Analyzing goal specificity, measurability, and feasibility..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Calculating goal health score..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Goal Intelligence Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Analyzing goal semantics and health dimensions."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Goal analyzed successfully."),
            "actionableInsights": result.get("actionableInsights", []),
            "confidence": result.get("confidence", 0.9),
            "timestamp": timestamp,
            "tokensUsed": len(content.split()) // 2 + len(prompt.split()) // 2  # simple approximation
        }
        
        if stream_callback:
            await stream_callback({"type": "complete", "data": final_result})
        
        return final_result
    except Exception as e:
        error_result = {
            "agentName": "Goal Intelligence Agent",
            "goalInput": goal,
            "reasoning": f"Error during Goal Intelligence evaluation: {str(e)}",
            "output": {
                "domain": project,
                "goal_type": "Unknown",
                "goal_health_score": 50,
                "specificity": 50,
                "measurability": 50,
                "feasibility": 50,
                "clarity": 50,
                "reason": f"Evaluation failed: {str(e)}",
                "stakeholders": [],
                "constraints": [],
                "dependencies": []
            },
            "plainEnglishSummary": f"Error running Goal Intelligence: {str(e)}",
            "actionableInsights": ["Review the logs and try resubmitting."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
