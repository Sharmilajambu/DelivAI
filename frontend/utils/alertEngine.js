export function getAlerts(project) {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(`delivai_alerts_${project}`)) || [];
  } catch (e) {
    return [];
  }
}

export function saveAlerts(project, alerts) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`delivai_alerts_${project}`, JSON.stringify(alerts));
}

export function generateAlerts(project, currentRun, previousRun) {
  const alerts = getAlerts(project);
  const currentMetrics = currentRun?.metrics || {};
  const prevMetrics = previousRun?.metrics || {};
  const timestamp = new Date().toISOString();

  // 1. Health Score dropped below 30
  if (currentRun?.health_score !== undefined && currentRun?.health_score < 30) {
    alerts.unshift({
      id: `${currentRun.task_id}-health-critical`,
      type: "CRITICAL",
      message: `Health score has dropped to ${currentRun.health_score} (below critical threshold of 30)`,
      timestamp,
      read: false
    });
  }

  // Health improved / declined alerts
  if (previousRun && currentRun?.health_score !== undefined && previousRun?.health_score !== undefined) {
    const healthDiff = currentRun.health_score - previousRun.health_score;
    if (healthDiff > 0) {
      alerts.unshift({
        id: `${currentRun.task_id}-health-improved`,
        type: "SUCCESS",
        message: `Health score improved by +${healthDiff} points (now ${currentRun.health_score})`,
        timestamp,
        read: false
      });
    } else if (healthDiff < 0) {
      alerts.unshift({
        id: `${currentRun.task_id}-health-declined`,
        type: "CRITICAL",
        message: `Health score declined by ${healthDiff} points (now ${currentRun.health_score})`,
        timestamp,
        read: false
      });
    }
  }

  // 2. Goal Clarity dropped
  if (currentMetrics.goal_clarity !== undefined && prevMetrics.goal_clarity) {
    const drop = prevMetrics.goal_clarity - currentMetrics.goal_clarity;
    if (drop > 10) {
      alerts.unshift({
        id: `${currentRun.task_id}-clarity-drop`,
        type: "WARNING",
        message: `Goal clarity dropped by ${drop} points (now ${currentMetrics.goal_clarity}%) compared to baseline`,
        timestamp,
        read: false
      });
    }
  }

  // 3. Feasibility low
  if (currentMetrics.goal_feasibility !== undefined && currentMetrics.goal_feasibility < 60) {
    alerts.unshift({
      id: `${currentRun.task_id}-low-feasibility`,
      type: "CRITICAL",
      message: `Timeline feasibility is critically low at ${currentMetrics.goal_feasibility}%`,
      timestamp,
      read: false
    });
  }

  // 4. Success alert: All risks resolved or low risk score
  if (currentMetrics.risks_count === 0 && prevMetrics.risks_count > 0) {
    alerts.unshift({
      id: `${currentRun.task_id}-risks-resolved`,
      type: "SUCCESS",
      message: `All high-impact risks mitigated successfully!`,
      timestamp,
      read: false
    });
  }

  const trimmed = alerts.slice(0, 50);
  saveAlerts(project, trimmed);
  return trimmed;
}
