def calculate_health_score(clarity: int, risk_score: int, feasibility: int, kpi_completeness: int) -> dict:
    """Calculates goal feasibility and health score dynamically based on agent outputs."""
    score = int((clarity + (100 - risk_score) + feasibility + kpi_completeness) / 4)
    score = max(0, min(100, score))
    
    factors = [
        {"factor": "Goal Clarity", "impact": clarity, "detail": f"Clarity of goals and objectives: {clarity}/100"},
        {"factor": "Risk Exposure", "impact": -(risk_score // 3), "detail": f"Total risk exposure score: {risk_score}/100"},
        {"factor": "Timeline Feasibility", "impact": feasibility, "detail": f"Estimated plan feasibility: {feasibility}%"},
        {"factor": "KPI Completeness", "impact": kpi_completeness, "detail": f"Comprehensive tracking depth: {kpi_completeness}%"}
    ]
    
    if score >= 85:
        grade = "Robust & Healthy"
    elif score >= 70:
        grade = "Feasible with Monitoring"
    elif score >= 50:
        grade = "At Risk / Tight Timeline"
    else:
        grade = "High Risk / Unfeasible"
        
    return {"score": score, "grade": grade, "factors": factors}
