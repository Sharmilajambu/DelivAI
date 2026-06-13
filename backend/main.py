# import uuid
# from datetime import datetime, timezone
# from typing import Optional

# from dotenv import load_dotenv
# from fastapi import BackgroundTasks, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
# from pydantic import BaseModel
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.responses import PlainTextResponse

# from agents.supervisor import _task_payload, run_pipeline, set_broadcast, task_store
# from mock_apis.mock_data import router as mock_router
# from models.schemas import (
#     AnalyticsResponse,
#     ApproveRequest,
#     GoalRequest,
#     RejectRequest,
#     TaskStatus,
#     TaskSummary,
# )
# from services.websocket_manager import ws_manager

# load_dotenv()

# app = FastAPI(title="DelivAI", version="2.0.0", description="Advanced 6-agent delivery intelligence pipeline")

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# app.include_router(mock_router)


# @app.on_event("startup")
# def startup_event():
#     from services.db import db_init
#     db_init()


# async def _broadcast_task(task_id: str, _data: dict | None = None):
#     if _data is None:
#         from services.db import get_task
#         _data = get_task(task_id)
#     if _data:
#         # Convert model properties to match frontend expects if needed, get_task already does this
#         await ws_manager.broadcast(task_id, {"type": "task_update", "data": _data})


# set_broadcast(_broadcast_task)


# def _build_task_status(task: dict) -> TaskStatus:
#     return TaskStatus(
#         task_id=task["task_id"],
#         status=task["status"],
#         steps=task["steps"],
#         report=task.get("report"),
#         risk_level=task.get("risk_level"),
#         health_score=task.get("health_score"),
#         goal=task.get("goal"),
#         project=task.get("project"),
#         risk_details=task.get("risk_details"),
#         metrics=task.get("metrics"),
#         agent_outputs=task.get("agent_outputs"),
#         events=task.get("events"),
#         created_at=task.get("created_at"),
#         completed_at=task.get("completed_at"),
#         duration_seconds=task.get("duration_seconds"),
#         error=task.get("error"),
#     )


# @app.get("/health")
# async def health():
#     from services.db import get_all_tasks
#     tasks = get_all_tasks()
#     active_count = sum(1 for t in tasks if t["status"] == "running")
#     return {
#         "status": "ok",
#         "version": "2.0.0",
#         "active_tasks": active_count,
#         "total_tasks": len(tasks),
#         "timestamp": datetime.now(timezone.utc).isoformat(),
#     }


# @app.get("/projects")
# async def get_projects():
#     from services.db import get_all_project_configs
#     try:
#         configs = get_all_project_configs()
#         if configs:
#             return {
#                 "projects": [
#                     {"id": k, "name": k, "description": f"{k} engagement delivery data"}
#                     for k in configs.keys()
#                 ]
#             }
#     except Exception:
#         pass
    
#     from mock_apis.mock_data import PROJECTS
#     return {
#         "projects": [
#             {"id": k, "name": k, "description": f"{k} engagement delivery data"}
#             for k in PROJECTS
#         ]
#     }


# @app.get("/analytics", response_model=AnalyticsResponse)
# async def get_analytics():
#     from services.db import get_all_tasks
#     tasks = get_all_tasks()
#     completed = [t for t in tasks if t["status"] in ("completed", "approved", "rejected")]
#     scores = [t["health_score"] for t in completed if t.get("health_score") is not None]
#     risk_dist: dict[str, int] = {}
#     for t in tasks:
#         rl = t.get("risk_level")
#         if rl:
#             risk_dist[rl] = risk_dist.get(rl, 0) + 1

#     return AnalyticsResponse(
#         total_runs=len(tasks),
#         completed=len([t for t in tasks if t["status"] == "completed"]),
#         approved=len([t for t in tasks if t["status"] == "approved"]),
#         rejected=len([t for t in tasks if t["status"] == "rejected"]),
#         failed=len([t for t in tasks if t["status"] == "failed"]),
#         avg_health_score=round(sum(scores) / len(scores), 1) if scores else None,
#         risk_distribution=risk_dist,
#     )


# @app.get("/tasks", response_model=list[TaskSummary])
# async def list_tasks(limit: int = 20):
#     from services.db import list_tasks as db_list_tasks
#     tasks = db_list_tasks(limit)
#     return [
#         TaskSummary(
#             task_id=t["task_id"],
#             goal=t.get("goal", ""),
#             project=t.get("project", "BFSI"),
#             status=t["status"],
#             risk_level=t.get("risk_level"),
#             health_score=t.get("health_score"),
#             created_at=t.get("created_at"),
#         )
#         for t in tasks
#     ]


# @app.post("/run-agent")
# async def run_agent(request: GoalRequest, background_tasks: BackgroundTasks):
#     try:
#         # Validate input
#         if not request.goal or len(request.goal.strip()) < 10:
#             raise HTTPException(status_code=400, detail="Goal must be at least 10 characters long")
        
#         if not request.project:
#             raise HTTPException(status_code=400, detail="Project must be specified")
        
#         task_id = str(uuid.uuid4())
#         background_tasks.add_task(
#             run_pipeline, task_id, request.goal, request.project, request.priority, request.attachments, request.previous_open_actions
#         )
#         return {"task_id": task_id, "project": request.project}
#     except HTTPException:
#         raise
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Failed to initialize pipeline: {str(e)}")


# @app.get("/status/{task_id}", response_model=TaskStatus)
# async def get_status(task_id: str):
#     try:
#         from services.db import get_task
#         task = get_task(task_id)
#         if not task:
#             raise HTTPException(status_code=404, detail="Task not found")
#         return _build_task_status(task)
#     except HTTPException:
#         raise
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Failed to retrieve task status: {str(e)}")


# class ActionUpdate(BaseModel):
#     completed: Optional[bool] = None
#     assignee: Optional[str] = None


# @app.get("/tasks/{task_id}/actions")
# async def get_task_actions(task_id: str):
#     from services.db import get_action_items
#     return get_action_items(task_id)


# @app.put("/tasks/{task_id}/actions/{item_id}")
# async def update_task_action(task_id: str, item_id: str, payload: ActionUpdate):
#     from services.db import update_action_item
#     updates = {}
#     if payload.completed is not None:
#         updates["completed"] = payload.completed
#     if payload.assignee is not None:
#         updates["assignee"] = payload.assignee
        
#     updated = update_action_item(task_id, item_id, updates)
#     if not updated:
#         raise HTTPException(status_code=404, detail="Action item not found")
#     return updated


# from fastapi.responses import PlainTextResponse, Response


# @app.get("/report/{task_id}/download")
# async def download_report(task_id: str, format: str = "md"):
#     try:
#         from services.db import get_task
#         task = get_task(task_id)
#         if not task or not task.get("report"):
#             raise HTTPException(status_code=404, detail="Report not found")
        
#         if format.lower() == "pdf":
#             from services.pdf_generator import markdown_to_pdf_bytes
#             title = f"DelivAI Executive Audit: {task.get('project', 'BFSI')} Engagement"
#             try:
#                 pdf_bytes = markdown_to_pdf_bytes(task["report"], title=title)
#                 filename = f"delivai-report-{task_id[:8]}.pdf"
#                 return Response(
#                     content=pdf_bytes,
#                     headers={"Content-Disposition": f'attachment; filename="{filename}"'},
#                     media_type="application/pdf",
#                 )
#             except Exception as e:
#                 raise HTTPException(status_code=500, detail=f"PDF Generation failed: {str(e)}")

#         filename = f"delivai-report-{task_id[:8]}.md"
#         return PlainTextResponse(
#             content=task["report"],
#             headers={"Content-Disposition": f'attachment; filename="{filename}"'},
#             media_type="text/markdown",
#         )
#     except HTTPException:
#         raise
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Failed to download report: {str(e)}")


# @app.post("/report/approve")
# async def approve_report(request: ApproveRequest):
#     try:
#         from services.db import get_task, save_task
#         task = get_task(request.task_id)
#         if not task:
#             raise HTTPException(status_code=404, detail="Task not found")
#         task["status"] = "approved"
#         task["approval_comment"] = request.comment
#         if "events" not in task or task["events"] is None:
#             task["events"] = []
#         task["events"].append({
#             "timestamp": datetime.now(timezone.utc).isoformat(),
#             "message": f"Report approved{f': {request.comment}' if request.comment else ''}",
#             "level": "success",
#         })
#         save_task(request.task_id, task)
#         await _broadcast_task(request.task_id)
#         return {"status": "approved", "task_id": request.task_id}
#     except HTTPException:
#         raise
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Failed to approve report: {str(e)}")


# @app.post("/report/reject")
# async def reject_report(request: RejectRequest):
#     try:
#         from services.db import get_task, save_task
#         task = get_task(request.task_id)
#         if not task:
#             raise HTTPException(status_code=404, detail="Task not found")
#         task["status"] = "rejected"
#         task["rejection_reason"] = request.reason
#         if "events" not in task or task["events"] is None:
#             task["events"] = []
#         task["events"].append({
#             "timestamp": datetime.now(timezone.utc).isoformat(),
#             "message": f"Report rejected{f': {request.reason}' if request.reason else ''}",
#             "level": "warning",
#         })
#         save_task(request.task_id, task)
#         await _broadcast_task(request.task_id)
#         return {"status": "rejected", "task_id": request.task_id}
#     except HTTPException:
#         raise
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"Failed to reject report: {str(e)}")


# class ChatRequest(BaseModel):
#     message: str


# @app.get("/report/{task_id}/chat")
# async def get_chat_history_endpoint(task_id: str):
#     from services.db import get_task, get_chat_history
#     task = get_task(task_id)
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")
#     history = get_chat_history(task_id)
#     return {"messages": history}


# @app.post("/report/{task_id}/chat")
# async def chat_with_report(task_id: str, request: ChatRequest):
#     from services.db import get_task, get_chat_history, save_chat_message
#     from services.rag import generate_rag_response
    
#     task = get_task(task_id)
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")
    
#     # Get previous conversation logs
#     history = get_chat_history(task_id, limit=6)
    
#     try:
#         # Run real RAG pipeline
#         result = await generate_rag_response(task, request.message, history=history)
        
#         # Persist conversation
#         save_chat_message(task_id, "user", request.message)
#         save_chat_message(task_id, "assistant", result["response"], citations=result["citations"])
        
#         return {
#             "response": result["response"],
#             "citations": result["citations"]
#         }
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=f"LLM RAG Error: {str(e)}")


# @app.websocket("/ws/{task_id}")
# async def websocket_endpoint(websocket: WebSocket, task_id: str):
#     from services.db import get_task
#     from starlette.websockets import WebSocketState
#     await ws_manager.connect(task_id, websocket)
#     task = get_task(task_id)
#     if task:
#         try:
#             await websocket.send_json({
#                 "type": "task_update",
#                 "data": task,
#             })
#         except Exception:
#             ws_manager.disconnect(task_id, websocket)
#             return
#     try:
#         while True:
#             await websocket.receive_text()
#     except (WebSocketDisconnect, Exception):
#         ws_manager.disconnect(task_id, websocket)


# @app.get("/stream/{task_id}")
# async def stream_agent_output(task_id: str):
#     """SSE endpoint for real-time agent output streaming."""
#     from fastapi.responses import StreamingResponse
#     from services.db import get_task
    
#     async def event_generator():
#         task = get_task(task_id)
#         if not task:
#             yield f"data: {json.dumps({'type': 'error', 'message': 'Task not found'})}\n\n"
#             return
        
#         # Stream initial task state
#         yield f"data: {json.dumps({'type': 'task_update', 'data': task})}\n\n"
        
#         # Stream agent outputs as they complete
#         last_step_count = 0
#         while task["status"] == "running":
#             await asyncio.sleep(0.5)
#             task = get_task(task_id)
#             if not task:
#                 break
            
#             # Check for new completed steps
#             current_step_count = sum(1 for step in task.get("steps", []) if step["status"] in ("completed", "failed"))
#             if current_step_count > last_step_count:
#                 # Stream the latest agent output
#                 agent_outputs = task.get("agent_outputs", {})
#                 steps = task.get("steps", [])
                
#                 for step in steps:
#                     if step["status"] in ("completed", "failed"):
#                         step_name = step["name"]
#                         # Map step name to agent key
#                         agent_key_map = {
#                             "Supervisor": "supervisor",
#                             "Goal Intelligence Agent": "goal_intelligence",
#                             "Risk Analysis Agent": "risk_analysis",
#                             "KPI & Metrics Agent": "kpi_metrics",
#                             "Timeline & Milestone Agent": "timeline_milestone",
#                             "Stakeholder Intelligence Agent": "stakeholder_intelligence",
#                             "Report Generator": "report_generator"
#                         }
#                         agent_key = agent_key_map.get(step_name)
#                         if agent_key and agent_key in agent_outputs:
#                             agent_output = agent_outputs[agent_key]
#                             yield f"data: {json.dumps({'type': 'agent_complete', 'agent': agent_key, 'data': agent_output})}\n\n"
                
#                 last_step_count = current_step_count
            
#             # Stream progress updates
#             yield f"data: {json.dumps({'type': 'progress', 'data': task})}\n\n"
        
#         # Final completion
#         task = get_task(task_id)
#         if task:
#             yield f"data: {json.dumps({'type': 'complete', 'data': task})}\n\n"
    
#     return StreamingResponse(
#         event_generator(),
#         media_type="text/event-stream",
#         headers={
#             "Cache-Control": "no-cache",
#             "Connection": "keep-alive",
#             "X-Accel-Buffering": "no"
#         }
#     )

import asyncio
import json
import uuid
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response, StreamingResponse
from pydantic import BaseModel

from agents.supervisor import run_pipeline, set_broadcast, task_store
from mock_apis.mock_data import router as mock_router
from models.schemas import (
    AnalyticsResponse,
    ApproveRequest,
    GoalRequest,
    RejectRequest,
    TaskStatus,
    TaskSummary,
)
from services.websocket_manager import ws_manager

load_dotenv()

app = FastAPI(title="DelivAI", version="2.0.0", description="Advanced 6-agent delivery intelligence pipeline")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mock_router)


@app.on_event("startup")
def startup_event():
    from services.db import db_init
    db_init()


async def _broadcast_task(task_id: str, _data: dict | None = None):
    if _data is None:
        from services.db import get_task
        _data = get_task(task_id)
    if _data:
        await ws_manager.broadcast(task_id, {"type": "task_update", "data": _data})


set_broadcast(_broadcast_task)


def _build_task_status(task: dict) -> TaskStatus:
    return TaskStatus(
        task_id=task["task_id"],
        status=task["status"],
        steps=task["steps"],
        report=task.get("report"),
        risk_level=task.get("risk_level"),
        health_score=task.get("health_score"),
        goal=task.get("goal"),
        project=task.get("project"),
        risk_details=task.get("risk_details"),
        metrics=task.get("metrics"),
        agent_outputs=task.get("agent_outputs"),
        events=task.get("events"),
        created_at=task.get("created_at"),
        completed_at=task.get("completed_at"),
        duration_seconds=task.get("duration_seconds"),
        error=task.get("error"),
    )


@app.get("/health")
async def health():
    from services.db import get_all_tasks
    tasks = get_all_tasks()
    active_count = sum(1 for t in tasks if t["status"] == "running")
    return {
        "status": "ok",
        "version": "2.0.0",
        "active_tasks": active_count,
        "total_tasks": len(tasks),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/projects")
async def get_projects():
    from services.db import get_all_project_configs
    try:
        configs = get_all_project_configs()
        if configs:
            return {
                "projects": [
                    {"id": k, "name": k, "description": f"{k} engagement delivery data"}
                    for k in configs.keys()
                ]
            }
    except Exception:
        pass

    from mock_apis.mock_data import PROJECTS
    return {
        "projects": [
            {"id": k, "name": k, "description": f"{k} engagement delivery data"}
            for k in PROJECTS
        ]
    }


@app.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics():
    from services.db import get_all_tasks
    tasks = get_all_tasks()
    completed = [t for t in tasks if t["status"] in ("completed", "approved", "rejected")]
    scores = [t["health_score"] for t in completed if t.get("health_score") is not None]
    risk_dist: dict[str, int] = {}
    for t in tasks:
        rl = t.get("risk_level")
        if rl:
            risk_dist[rl] = risk_dist.get(rl, 0) + 1

    return AnalyticsResponse(
        total_runs=len(tasks),
        completed=len([t for t in tasks if t["status"] == "completed"]),
        approved=len([t for t in tasks if t["status"] == "approved"]),
        rejected=len([t for t in tasks if t["status"] == "rejected"]),
        failed=len([t for t in tasks if t["status"] == "failed"]),
        avg_health_score=round(sum(scores) / len(scores), 1) if scores else None,
        risk_distribution=risk_dist,
    )


@app.get("/tasks", response_model=list[TaskSummary])
async def list_tasks(limit: int = 20):
    from services.db import list_tasks as db_list_tasks
    tasks = db_list_tasks(limit)
    return [
        TaskSummary(
            task_id=t["task_id"],
            goal=t.get("goal", ""),
            project=t.get("project", "BFSI"),
            status=t["status"],
            risk_level=t.get("risk_level"),
            health_score=t.get("health_score"),
            created_at=t.get("created_at"),
        )
        for t in tasks
    ]


@app.post("/run-agent")
async def run_agent(request: GoalRequest, background_tasks: BackgroundTasks):
    try:
        if not request.goal or len(request.goal.strip()) < 10:
            raise HTTPException(status_code=400, detail="Goal must be at least 10 characters long")

        if not request.project:
            raise HTTPException(status_code=400, detail="Project must be specified")

        task_id = str(uuid.uuid4())
        background_tasks.add_task(
            run_pipeline, task_id, request.goal, request.project, request.priority, request.attachments, request.previous_open_actions
        )
        return {"task_id": task_id, "project": request.project}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to initialize pipeline: {str(e)}")


@app.get("/status/{task_id}", response_model=TaskStatus)
async def get_status(task_id: str):
    try:
        from services.db import get_task
        task = get_task(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        return _build_task_status(task)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve task status: {str(e)}")


class ActionUpdate(BaseModel):
    completed: Optional[bool] = None
    assignee: Optional[str] = None


@app.get("/tasks/{task_id}/actions")
async def get_task_actions(task_id: str):
    from services.db import get_action_items
    return get_action_items(task_id)


@app.put("/tasks/{task_id}/actions/{item_id}")
async def update_task_action(task_id: str, item_id: str, payload: ActionUpdate):
    from services.db import update_action_item
    updates = {}
    if payload.completed is not None:
        updates["completed"] = payload.completed
    if payload.assignee is not None:
        updates["assignee"] = payload.assignee

    updated = update_action_item(task_id, item_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail="Action item not found")
    return updated


@app.get("/report/{task_id}/download")
async def download_report(task_id: str, format: str = "md"):
    try:
        from services.db import get_task
        task = get_task(task_id)
        if not task or not task.get("report"):
            raise HTTPException(status_code=404, detail="Report not found")

        if format.lower() == "pdf":
            from services.pdf_generator import markdown_to_pdf_bytes
            title = f"DelivAI Executive Audit: {task.get('project', 'BFSI')} Engagement"
            try:
                pdf_bytes = markdown_to_pdf_bytes(task["report"], title=title)
                filename = f"delivai-report-{task_id[:8]}.pdf"
                return Response(
                    content=pdf_bytes,
                    headers={"Content-Disposition": f'attachment; filename="{filename}"'},
                    media_type="application/pdf",
                )
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"PDF Generation failed: {str(e)}")

        filename = f"delivai-report-{task_id[:8]}.md"
        return PlainTextResponse(
            content=task["report"],
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
            media_type="text/markdown",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to download report: {str(e)}")


@app.post("/report/approve")
async def approve_report(request: ApproveRequest):
    try:
        from services.db import get_task, save_task
        task = get_task(request.task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        task["status"] = "approved"
        task["approval_comment"] = request.comment
        if "events" not in task or task["events"] is None:
            task["events"] = []
        task["events"].append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": f"Report approved{f': {request.comment}' if request.comment else ''}",
            "level": "success",
        })
        save_task(request.task_id, task)
        await _broadcast_task(request.task_id)
        return {"status": "approved", "task_id": request.task_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to approve report: {str(e)}")


@app.post("/report/reject")
async def reject_report(request: RejectRequest):
    try:
        from services.db import get_task, save_task
        task = get_task(request.task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        task["status"] = "rejected"
        task["rejection_reason"] = request.reason
        if "events" not in task or task["events"] is None:
            task["events"] = []
        task["events"].append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "message": f"Report rejected{f': {request.reason}' if request.reason else ''}",
            "level": "warning",
        })
        save_task(request.task_id, task)
        await _broadcast_task(request.task_id)
        return {"status": "rejected", "task_id": request.task_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to reject report: {str(e)}")


class ChatRequest(BaseModel):
    message: str


@app.get("/report/{task_id}/chat")
async def get_chat_history_endpoint(task_id: str):
    from services.db import get_task, get_chat_history
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    history = get_chat_history(task_id)
    return {"messages": history}


@app.post("/report/{task_id}/chat")
async def chat_with_report(task_id: str, request: ChatRequest):
    from services.db import get_task, get_chat_history, save_chat_message
    from services.rag import generate_rag_response

    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    history = get_chat_history(task_id, limit=6)

    try:
        result = await generate_rag_response(task, request.message, history=history)
        save_chat_message(task_id, "user", request.message)
        save_chat_message(task_id, "assistant", result["response"], citations=result["citations"])
        return {
            "response": result["response"],
            "citations": result["citations"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM RAG Error: {str(e)}")


@app.websocket("/ws/{task_id}")
async def websocket_endpoint(websocket: WebSocket, task_id: str):
    from services.db import get_task
    await ws_manager.connect(task_id, websocket)
    task = get_task(task_id)
    if task:
        try:
            await websocket.send_json({
                "type": "task_update",
                "data": task,
            })
        except Exception:
            ws_manager.disconnect(task_id, websocket)
            return
    try:
        while True:
            await websocket.receive_text()
    except (WebSocketDisconnect, Exception):
        ws_manager.disconnect(task_id, websocket)


@app.get("/stream/{task_id}")
async def stream_agent_output(task_id: str):
    """SSE endpoint for real-time agent output streaming."""
    from services.db import get_task

    async def event_generator():
        task = get_task(task_id)
        if not task:
            yield f"data: {json.dumps({'type': 'error', 'message': 'Task not found'})}\n\n"
            return

        yield f"data: {json.dumps({'type': 'task_update', 'data': task})}\n\n"

        last_step_count = 0
        while task["status"] == "running":
            await asyncio.sleep(0.5)
            task = get_task(task_id)
            if not task:
                break

            current_step_count = sum(1 for step in task.get("steps", []) if step["status"] in ("completed", "failed"))
            if current_step_count > last_step_count:
                agent_outputs = task.get("agent_outputs", {})
                steps = task.get("steps", [])

                agent_key_map = {
                    "Supervisor": "supervisor",
                    "Goal Intelligence Agent": "goal_intelligence",
                    "Risk Analysis Agent": "risk_analysis",
                    "KPI & Metrics Agent": "kpi_metrics",
                    "Timeline & Milestone Agent": "timeline_milestone",
                    "Stakeholder Intelligence Agent": "stakeholder_intelligence",
                    "Report Generator": "report_generator",
                }

                for step in steps:
                    if step["status"] in ("completed", "failed"):
                        agent_key = agent_key_map.get(step["name"])
                        if agent_key and agent_key in agent_outputs:
                            yield f"data: {json.dumps({'type': 'agent_complete', 'agent': agent_key, 'data': agent_outputs[agent_key]})}\n\n"

                last_step_count = current_step_count

            yield f"data: {json.dumps({'type': 'progress', 'data': task})}\n\n"

        task = get_task(task_id)
        if task:
            yield f"data: {json.dumps({'type': 'complete', 'data': task})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )