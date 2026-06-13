import os
import json
import asyncio
from datetime import datetime, timezone
from typing import AsyncGenerator
from dotenv import load_dotenv
from langchain_groq import ChatGroq

from agents.goal_intelligence import run_goal_intelligence_agent
from agents.risk_analysis import run_risk_analysis_agent
from agents.kpi_metrics import run_kpi_metrics_agent
from agents.timeline_milestone import run_timeline_milestone_agent
from agents.stakeholder_intelligence import run_stakeholder_intelligence_agent
from agents.report_generator import run_report_generator_agent
from services.health_score import calculate_health_score

load_dotenv()

task_store: dict = {}

PIPELINE_STEPS = [
    "Supervisor",
    "Goal Intelligence Agent",
    "Risk Analysis Agent",
    "KPI & Metrics Agent",
    "Timeline & Milestone Agent",
    "Stakeholder Intelligence Agent",
    "Report Generator",
]

_broadcast_fn = None

def set_broadcast(fn):
    global _broadcast_fn
    _broadcast_fn = fn

def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def _init_steps() -> list:
    return [
        {"name": name, "status": "waiting", "started_at": None, "completed_at": None, "duration_ms": None}
        for name in PIPELINE_STEPS
    ]

def _set_step_status(steps: list, index: int, status: str) -> None:
    step = steps[index]
    step["status"] = status
    now = _now_iso()
    if status == "running":
        step["started_at"] = now
    elif status in ("completed", "failed"):
        step["completed_at"] = now
        if step.get("started_at"):
            try:
                start = datetime.fromisoformat(step["started_at"])
                end = datetime.fromisoformat(now)
                step["duration_ms"] = int((end - start).total_seconds() * 1000)
            except Exception:
                step["duration_ms"] = None

async def _notify(task_id: str):
    if task_id in task_store:
        try:
            from services.db import save_task
            save_task(task_id, task_store[task_id])
        except Exception as e:
            print("Failed to save task to DB in _notify:", e)
            
    if _broadcast_fn and task_id in task_store:
        await _broadcast_fn(task_id, _task_payload(task_id))

def _task_payload(task_id: str) -> dict:
    t = task_store[task_id]
    return {
        "task_id": t["task_id"],
        "status": t["status"],
        "steps": t["steps"],
        "report": t.get("report"),
        "risk_level": t.get("risk_level"),
        "health_score": t.get("health_score"),
        "goal": t.get("goal"),
        "project": t.get("project"),
        "risk_details": t.get("risk_details"),
        "metrics": t.get("metrics"),
        "agent_outputs": t.get("agent_outputs"),
        "events": t.get("events"),
        "created_at": t.get("created_at"),
        "completed_at": t.get("completed_at"),
        "duration_seconds": t.get("duration_seconds"),
        "error": t.get("error"),
    }

def _add_event(task_id: str, message: str, level: str = "info"):
    task_store[task_id]["events"].append({
        "timestamp": _now_iso(),
        "message": message,
        "level": level,
    })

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

async def run_supervisor_agent(goal: str, project: str, stream_callback=None) -> dict:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        result = {
            "agentName": "Supervisor Agent",
            "goalInput": goal,
            "reasoning": "Missing Groq API Key.",
            "output": {
                "interpretation": f"Analyze goal: {goal}",
                "downstream_agents": ["Goal Intelligence Agent", "Risk Analysis Agent", "KPI & Metrics Agent", "Timeline & Milestone Agent", "Stakeholder Intelligence Agent", "Report Generator"]
            },
            "plainEnglishSummary": "I've received your goal. Please configure GROQ_API_KEY to see dynamic goal decomposition.",
            "actionableInsights": ["Set GROQ_API_KEY env variable."],
            "confidence": 0.5,
            "timestamp": _now_iso(),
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
    
    prompt = f"""You are the Supervisor Agent, the lead orchestrator of a multi-agent project management system.
The Project Manager (PM) has entered the following goal:

PM Goal: "{goal}"
Project Area: {project}

Decompose this goal into a high-level orchestration plan. 
Identify:
1. A clear interpretation of what this goal aims to achieve ("interpretation").
2. The domain and category of this goal.
3. Relevant risk categories to watch out for.
4. Downstream agents that should process this goal and why.
5. High-level timeline milestones.

Output a single valid JSON block containing:
{{
  "reasoning": "Explain your orchestration decomposition plan",
  "output": {{
    "interpretation": "A clear, 1-2 sentence statement: 'I've analyzed your goal. Here is what I understood...'",
    "downstream_agents": ["list", "of", "agents", "needed"],
    "milestones": ["high-level", "milestones"],
    "domain_category": "healthcare/IT/etc."
  }},
  "plainEnglishSummary": "A friendly summary showing the PM: 'Here is what I understood from your goal and the execution plan I have created.'",
  "actionableInsights": ["Immediate operational note"],
  "confidence": (float between 0.0 and 1.0)
}}

Make sure to return valid JSON ONLY. Do not write any explanations before or after the JSON block."""

    try:
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Analyzing goal structure and domain..."})
        
        response = await llm.ainvoke(prompt)
        content = response.content.strip()
        
        if stream_callback:
            await stream_callback({"type": "thinking", "message": "Parsing LLM response..."})
        
        result = _extract_json(content)
        
        final_result = {
            "agentName": "Supervisor Agent",
            "goalInput": goal,
            "reasoning": result.get("reasoning", "Routing goal inputs to specialized agents."),
            "output": result.get("output", {}),
            "plainEnglishSummary": result.get("plainEnglishSummary", "Supervisor parsed the goal."),
            "actionableInsights": result.get("actionableInsights", []),
            "confidence": result.get("confidence", 0.95),
            "timestamp": _now_iso(),
            "tokensUsed": len(content.split()) // 2 + len(prompt.split()) // 2
        }
        
        if stream_callback:
            await stream_callback({"type": "complete", "data": final_result})
        
        return final_result
    except Exception as e:
        error_result = {
            "agentName": "Supervisor Agent",
            "goalInput": goal,
            "reasoning": f"Supervisor failed: {str(e)}",
            "output": {
                "interpretation": f"Parsed: {goal}",
                "downstream_agents": ["Goal Intelligence Agent", "Risk Analysis Agent", "KPI & Metrics Agent", "Timeline & Milestone Agent", "Stakeholder Intelligence Agent", "Report Generator"]
            },
            "plainEnglishSummary": f"Supervisor encountered an error: {str(e)}",
            "actionableInsights": ["Try again or review log files."],
            "confidence": 0.0,
            "timestamp": _now_iso(),
            "tokensUsed": 0
        }
        if stream_callback:
            await stream_callback({"type": "error", "data": error_result})
        return error_result

async def _run_step(task_id: str, steps: list, index: int, coro, output_key: str, stream_callback=None):
    _set_step_status(steps, index, "running")
    task_store[task_id]["steps"] = steps
    _add_event(task_id, f"{PIPELINE_STEPS[index]} started")
    await _notify(task_id)

    await asyncio.sleep(0.4)

    # Create a streaming callback wrapper that broadcasts via WebSocket
    async def streaming_wrapper(event: dict):
        if stream_callback:
            await stream_callback(event)
        # Also broadcast via WebSocket for real-time UI updates
        if _broadcast_fn:
            await _broadcast_fn(task_id, {
                "type": "agent_stream",
                "agent": output_key,
                "event": event
            })

    # Pass the streaming callback to the coroutine if it accepts it
    import inspect
    sig = inspect.signature(coro)
    if 'stream_callback' in sig.parameters:
        result = await coro(stream_callback=streaming_wrapper)
    else:
        result = await coro
    
    task_store[task_id]["agent_outputs"][output_key] = result
    _set_step_status(steps, index, "completed")
    task_store[task_id]["steps"] = steps
    _add_event(task_id, f"{PIPELINE_STEPS[index]} completed", "success")
    await _notify(task_id)
    return result

async def run_pipeline(task_id: str, goal: str, project: str = "BFSI", priority: str = "normal", attachments: list = None, previous_open_actions: list = None) -> None:
    started = datetime.now(timezone.utc)
    steps = _init_steps()
    
    attachments_list = []
    if attachments:
        for a in attachments:
            if hasattr(a, "dict"):
                attachments_list.append(a.dict())
            elif isinstance(a, dict):
                attachments_list.append(a)
            else:
                attachments_list.append({"filename": getattr(a, "filename", "unknown"), "content": getattr(a, "content", "")})
                
    task_store[task_id] = {
        "task_id": task_id,
        "status": "running",
        "steps": steps,
        "report": None,
        "risk_level": None,
        "health_score": None,
        "goal": goal,
        "project": project,
        "priority": priority,
        "risk_details": None,
        "metrics": None,
        "agent_outputs": {
            "attachments": attachments_list
        },
        "events": [],
        "created_at": started.isoformat(),
        "completed_at": None,
        "duration_seconds": None,
        "error": None,
        "approval_comment": None,
        "rejection_reason": None,
    }

    try:
        # Step 0: Supervisor
        _set_step_status(steps, 0, "running")
        _add_event(task_id, f"Supervisor analyzing PM Goal: '{goal}'")
        await _notify(task_id)
        
        async def supervisor_stream_callback(event: dict):
            if _broadcast_fn:
                await _broadcast_fn(task_id, {
                    "type": "agent_stream",
                    "agent": "supervisor",
                    "event": event
                })
        
        supervisor_out = await run_supervisor_agent(goal, project, stream_callback=supervisor_stream_callback)
        task_store[task_id]["agent_outputs"]["supervisor"] = supervisor_out
        _set_step_status(steps, 0, "completed")
        task_store[task_id]["steps"] = steps
        _add_event(task_id, "Supervisor routing goal to specialized agents", "success")
        await _notify(task_id)

        # Step 1: Goal Intelligence
        goal_intel = await _run_step(
            task_id, steps, 1, lambda stream_callback=None: run_goal_intelligence_agent(goal, project, stream_callback=stream_callback), "goal_intelligence"
        )

        # Step 2: Risk Analysis
        risk_data = await _run_step(
            task_id, steps, 2, lambda stream_callback=None: run_risk_analysis_agent(goal, goal_intel, stream_callback=stream_callback), "risk_analysis"
        )
        task_store[task_id]["risk_level"] = risk_data.get("output", {}).get("risk_level", "Medium")
        
        # Step 3: KPI & Metrics
        kpi_data = await _run_step(
            task_id, steps, 3, lambda stream_callback=None: run_kpi_metrics_agent(goal, goal_intel, stream_callback=stream_callback), "kpi_metrics"
        )

        # Step 4: Timeline & Milestone
        timeline_data = await _run_step(
            task_id, steps, 4, lambda stream_callback=None: run_timeline_milestone_agent(goal, goal_intel, stream_callback=stream_callback), "timeline_milestone"
        )

        # Step 5: Stakeholder Intelligence
        stakeholder_data = await _run_step(
            task_id, steps, 5, lambda stream_callback=None: run_stakeholder_intelligence_agent(goal, goal_intel, stream_callback=stream_callback), "stakeholder_intelligence"
        )

        # Calculate health score dynamically
        clarity = goal_intel.get("output", {}).get("clarity", 70)
        risk_score = risk_data.get("output", {}).get("risk_score", 30)
        feasibility = timeline_data.get("output", {}).get("feasibility_score", 70)
        kpi_completeness = kpi_data.get("output", {}).get("completeness_score", 70)
        
        health_data = calculate_health_score(clarity, risk_score, feasibility, kpi_completeness)
        task_store[task_id]["health_score"] = health_data["score"]

        # Populate risk_details with details needed for tooltips and reason panels
        risk_factors_list = []
        for r in risk_data.get("output", {}).get("risks", []):
            risk_factors_list.append({
                "name": r.get("description", "Risk Factor"),
                "severity": r.get("likelihood", "Medium").lower()
            })

        task_store[task_id]["risk_details"] = {
            "risk_score": risk_score,
            "risk_level": risk_data.get("output", {}).get("risk_level", "Medium"),
            "reason": risk_data.get("plainEnglishSummary", "Analysis completed. Review risks breakdown."),
            "recommended_action": risk_data.get("actionableInsights", ["Review mitigating procedures."])[0] if risk_data.get("actionableInsights") else "Implement controls.",
            "risks": risk_data.get("output", {}).get("risks", []),
            "risk_factors": risk_factors_list,
            "confidence": risk_data.get("confidence", 0.9)
        }

        # Populate metrics block for UI
        task_store[task_id]["metrics"] = {
            "health_grade": health_data.get("grade"),
            "health_factors": health_data.get("factors"),
            "goal_clarity": clarity,
            "goal_specificity": goal_intel.get("output", {}).get("specificity", 70),
            "goal_measurability": goal_intel.get("output", {}).get("measurability", 70),
            "goal_feasibility": feasibility,
            "kpi_completeness": kpi_completeness,
            "stakeholder_sentiment": stakeholder_data.get("output", {}).get("overall_sentiment_score", 0.5),
            "risks_count": len(risk_data.get("output", {}).get("risks", [])),
            "kpis_count": len(kpi_data.get("output", {}).get("kpis", [])),
            "phases_count": len(timeline_data.get("output", {}).get("phases", [])),
            "stakeholders_count": len(stakeholder_data.get("output", {}).get("stakeholders", [])),
            "kpis_list": kpi_data.get("output", {}).get("kpis", []),
            "risks_list": risk_data.get("output", {}).get("risks", []),
            "phases": timeline_data.get("output", {}).get("phases", []),
            "stakeholders": stakeholder_data.get("output", {}).get("stakeholders", [])
        }

        # Step 6: Report Generator
        _set_step_status(steps, 6, "running")
        task_store[task_id]["steps"] = steps
        _add_event(task_id, "Report Generator composing executive synthesis")
        await _notify(task_id)
        await asyncio.sleep(0.5)

        async def report_stream_callback(event: dict):
            if _broadcast_fn:
                await _broadcast_fn(task_id, {
                    "type": "agent_stream",
                    "agent": "report_generator",
                    "event": event
                })

        report_out = await run_report_generator_agent(
            goal,
            goal_intel,
            risk_data,
            kpi_data,
            timeline_data,
            stakeholder_data,
            health_data,
            stream_callback=report_stream_callback
        )
        task_store[task_id]["agent_outputs"]["report_generator"] = report_out
        
        # Pull markdown out of output
        report_md = report_out.get("output", {}).get("report_markdown", "# PM Executive Report")
        task_store[task_id]["report"] = report_md
        
        _set_step_status(steps, 6, "completed")
        task_store[task_id]["steps"] = steps
        task_store[task_id]["status"] = "completed"
        
        completed = datetime.now(timezone.utc)
        task_store[task_id]["completed_at"] = completed.isoformat()
        task_store[task_id]["duration_seconds"] = round((completed - started).total_seconds(), 2)

        try:
            from services.db import seed_action_items
            seed_action_items(task_id, task_store[task_id])
            _add_event(task_id, "Mitigation tasks seeded successfully", "success")
        except Exception as seed_exc:
            print("Failed to seed action items in supervisor:", seed_exc)
            _add_event(task_id, f"Seeding action items failed: {seed_exc}", "warning")
        
        try:
            from services.rag import index_task
            index_task(task_id, task_store[task_id])
            _add_event(task_id, "Report indexed for interactive AI Chat", "success")
        except Exception as index_exc:
            print("Failed to index task in supervisor:", index_exc)
            _add_event(task_id, f"RAG indexing skipped: {index_exc}", "warning")

        _add_event(task_id, "Goal decomposition pipeline completed successfully", "success")
        await _notify(task_id)

    except Exception as exc:
        for i, step in enumerate(steps):
            if step["status"] == "running":
                steps[i]["status"] = "failed"
        task_store[task_id]["steps"] = steps
        task_store[task_id]["status"] = "failed"
        task_store[task_id]["error"] = str(exc)
        _add_event(task_id, f"Pipeline failed: {exc}", "error")
        await _notify(task_id)
