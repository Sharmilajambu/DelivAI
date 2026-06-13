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

async def run_report_generator_agent(
    goal: str,
    goal_intel: dict,
    risk_analysis: dict,
    kpi_metrics: dict,
    timeline_milestone: dict,
    stakeholder_intel: dict,
    health_score_data: dict,
    stream_callback=None
) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    timestamp = datetime.now(timezone.utc).isoformat()
    
    if not api_key:
        result = {
            "agentName": "Report Generator Agent",
            "goalInput": goal,
            "reasoning": "Fallback mode: GROQ_API_KEY is missing.",
            "output": {
                "report_markdown": "# PM Goals Synthesis\nNo report generated due to missing API configuration.",
                "action_plan": {
                  "today": ["Configure API Keys"],
                  "this_week": ["Verify system settings"],
                  "this_month": ["Re-run pipeline audit"]
                }
            },
            "plainEnglishSummary": "Report generation skipped: API key missing.",
            "actionableInsights": ["Configure API keys."],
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
        temperature=0.3,
    )
    
    context = {
        "goal_intelligence": goal_intel,
        "risk_analysis": risk_analysis,
        "kpi_metrics": kpi_metrics,
        "timeline_milestone": timeline_milestone,
        "stakeholder_intelligence": stakeholder_intel,
        "health_score": health_score_data
    }

    prompt = f"""You are the Report Generator Agent, a principal project management consultant.
Synthesize all agent outputs into a comprehensive executive report for the following PM Goal:

PM Goal: "{goal}"

Agent Output Context:
{json.dumps(context, indent=2)}

Create a detailed executive report in Markdown. The report must contain these sections:
1. Executive Summary (High-level overview of the goal, health, and status)
2. Goal Analysis (Domain, goal type, clarity details)
3. KPIs & Success Metrics (List of derived KPIs, baseline assumptions, targets, measurement frequencies)
4. Risk Register (Top categorized risks, likelihood, impact, and mitigations)
5. Timeline & Roadmap (Phase breakdown, key tasks, and owners)
6. Stakeholder Plan (Stakeholders mapped by influence/interest, communication plan)
7. Recommended Actions (Concrete strategic guidance)

Also, formulate a "PM Action Plan" — step-by-step actions that the PM must do:
- TODAY (immediate actions)
- THIS WEEK (near-term tasks)
- THIS MONTH (longer-term items)

Output a single valid JSON block containing:
{{
  "reasoning": "Outline your synthesis and logic for drafting this executive report",
  "output": {{
    "report_markdown": "Full Markdown content formatted beautifully with clear headings",
    "action_plan": {{
      "today": ["action 1", "action 2"],
      "this_week": ["action 3", "action 4"],
      "this_month": ["action 5", "action 6"]
    }}
  }},
  "plainEnglishSummary": "A concise summary of the synthesis results and the final status of the goal audit session",
  "actionableInsights": ["2-3 main takeaways from the executive synthesis"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Synthesizing agent outputs into executive report..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Generating PM Action Plan..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Report Generator Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Synthesizing individual agent analysis documents into consolidated report."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Executive synthesis completed successfully."),
            "actionableInsights": result.get("actionableInsights", []),
            "confidence": result.get("confidence", 0.95),
            "timestamp": timestamp,
            "tokensUsed": len(content.split()) // 2 + len(prompt.split()) // 2
        }
        
        if stream_callback:
            await stream_callback({"type": "complete", "data": final_result})
        
        return final_result
    except Exception as e:
        error_result = {
            "agentName": "Report Generator Agent",
            "goalInput": goal,
            "reasoning": f"Error running Report Generator: {str(e)}",
            "output": {
                "report_markdown": f"# Executive Summary\nError synthesizing report: {str(e)}",
                "action_plan": {
                  "today": ["Resolve system error"],
                  "this_week": ["Investigate logs"],
                  "this_month": ["Re-run pipeline"]
                }
            },
            "plainEnglishSummary": f"Error performing synthesis: {str(e)}",
            "actionableInsights": ["Investigate API bounds and try again."],
            "confidence": 0.0,
            "timestamp": timestamp,
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result
