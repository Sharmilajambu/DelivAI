export function getActions(project) {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(`delivai_actions_${project}`)) || [];
  } catch (e) {
    return [];
  }
}

export function saveActions(project, actions) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`delivai_actions_${project}`, JSON.stringify(actions));
}

export function getOpenActionsForPayload(project) {
  const actions = getActions(project);
  return actions
    .filter(a => a.status === "Open" || a.status === "In Progress")
    .map(a => ({
      description: a.description,
      priority: a.priority,
      dueDate: a.dueDate,
      status: a.status
    }));
}

export function syncNewActions(project, runActionItems, taskId) {
  if (!runActionItems || !Array.isArray(runActionItems)) return getActions(project);
  
  const existing = getActions(project);
  const todayStr = new Date().toISOString().split("T")[0];
  
  // Flag overdue items
  const updated = existing.map(item => {
    if ((item.status === "Open" || item.status === "In Progress") && item.dueDate && item.dueDate < todayStr) {
      return { ...item, isOverdue: true };
    }
    return item;
  });
  
  runActionItems.forEach((newAct, index) => {
    // Prevent duplicate entries by description match
    const matchedIdx = updated.findIndex(
      (item) => item.description.toLowerCase() === newAct.description.toLowerCase()
    );
    
    if (matchedIdx === -1) {
      const now = new Date();
      const dueDays = newAct.due_days || 2;
      const dueDate = new Date();
      dueDate.setDate(now.getDate() + dueDays);
      
      updated.push({
        id: `${taskId || "run"}-action-${index}-${Date.now()}`,
        description: newAct.description,
        priority: newAct.priority || "Medium",
        assignee: "Delivery Manager",
        dueDate: dueDate.toISOString().split("T")[0],
        status: "Open",
        createdFromTaskId: taskId || ""
      });
    }
  });
  
  saveActions(project, updated);
  return updated;
}
