export function getHistory(project) {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(`delivai_history_${project}`)) || [];
  } catch (e) {
    return [];
  }
}

export function saveHistory(project, history) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`delivai_history_${project}`, JSON.stringify(history));
}

export function addToHistory(project, currentRun) {
  if (!currentRun || !currentRun.task_id) return [];
  const history = getHistory(project);
  
  // Check if this run is already in the history to avoid duplicate logs
  if (history.some(h => h.task_id === currentRun.task_id)) {
    return history;
  }

  history.push({
    task_id: currentRun.task_id,
    health_score: currentRun.health_score ?? 50,
    risk_level: currentRun.risk_level ?? "Medium",
    timestamp: currentRun.completed_at || currentRun.created_at || new Date().toISOString(),
    metrics: currentRun.metrics || {}
  });

  const trimmed = history.slice(-100);
  saveHistory(project, trimmed);
  return trimmed;
}
