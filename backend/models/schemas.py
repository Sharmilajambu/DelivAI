from typing import Any, Optional

from pydantic import BaseModel, Field


class Attachment(BaseModel):
    filename: str
    content: str


class GoalRequest(BaseModel):
    goal: str
    project: str = "BFSI"
    priority: str = "normal"
    attachments: Optional[list[Attachment]] = None
    previous_open_actions: Optional[list] = None


class TaskStatus(BaseModel):
    task_id: str
    status: str
    steps: list
    report: Optional[str] = None
    risk_level: Optional[str] = None
    health_score: Optional[int] = None
    goal: Optional[str] = None
    project: Optional[str] = None
    risk_details: Optional[dict] = None
    metrics: Optional[dict] = None
    agent_outputs: Optional[dict] = None
    events: Optional[list] = None
    created_at: Optional[str] = None
    completed_at: Optional[str] = None
    duration_seconds: Optional[float] = None
    error: Optional[str] = None


class ApproveRequest(BaseModel):
    task_id: str
    comment: Optional[str] = None


class RejectRequest(BaseModel):
    task_id: str
    reason: Optional[str] = None


class TaskSummary(BaseModel):
    task_id: str
    goal: str
    project: str
    status: str
    risk_level: Optional[str] = None
    health_score: Optional[int] = None
    created_at: Optional[str] = None


class AnalyticsResponse(BaseModel):
    total_runs: int
    completed: int
    approved: int
    rejected: int
    failed: int
    avg_health_score: Optional[float] = None
    risk_distribution: dict[str, int] = Field(default_factory=dict)
