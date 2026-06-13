import { useState, useEffect } from "react";

import { API_BASE, fetchJson } from "../lib/api";

export default function ActionItems({ taskId, taskData, fullPage = false }) {
  const [items, setItems] = useState([]);

  const status = taskData?.status;

  useEffect(() => {
    if (taskId) {
      fetchJson(`/tasks/${taskId}/actions`)
        .then(setItems)
        .catch(() => setItems([]));
      return;
    }
    if (!taskData) return;

    const list = [];
    const jira = taskData.agent_outputs?.jira || {};
    const snow = taskData.agent_outputs?.servicenow || {};
    const email = taskData.agent_outputs?.email || {};
    const risk = taskData.risk_details || {};

    if (jira.critical_findings) {
      jira.critical_findings.forEach((f, idx) => {
        list.push({
          id: `jira-${idx}`,
          source: "Jira",
          text: f,
          completed: false,
          assignee: "Scrum Master",
          priority: "High",
        });
      });
    }

    if (snow.critical_findings) {
      snow.critical_findings.forEach((f, idx) => {
        list.push({
          id: `snow-${idx}`,
          source: "ServiceNow",
          text: f,
          completed: false,
          assignee: "Ops Lead",
          priority: "Critical",
        });
      });
    }

    if (email.critical_findings) {
      email.critical_findings.forEach((f, idx) => {
        list.push({
          id: `email-${idx}`,
          source: "Email",
          text: f,
          completed: false,
          assignee: "Account Manager",
          priority: "Medium",
        });
      });
    }

    if (risk.recommended_action && list.length === 0) {
      // Fallback to recommended actions if no findings are returned
      list.push({
        id: "risk-rec",
        source: "AI Analyst",
        text: risk.recommended_action,
        completed: false,
        assignee: "Delivery Manager",
        priority: "High",
      });
    }

    setItems(list);
  }, [taskId, status]);

  const toggleComplete = (id) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const nextCompleted = !item.completed;

    // Optimistically update locally
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, completed: nextCompleted } : i))
    );

    if (taskId) {
      fetchJson(`/tasks/${taskId}/actions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: nextCompleted }),
      }).catch((err) => {
        console.error("Failed to update action completion:", err);
        // Revert on failure
        setItems((prev) =>
          prev.map((i) => (i.id === id ? { ...i, completed: !nextCompleted } : i))
        );
      });
    }
  };

  const updateAssignee = (id, assignee) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;

    // Optimistically update locally
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, assignee } : i))
    );

    if (taskId) {
      fetchJson(`/tasks/${taskId}/actions/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignee }),
      }).catch((err) => {
        console.error("Failed to update action assignee:", err);
        // Revert on failure
        setItems((prev) =>
          prev.map((i) => (i.id === id ? { ...i, assignee: item.assignee } : i))
        );
      });
    }
  };

  if (!items.length) {
    return (
      <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5 text-center text-sm text-gray-500">
        No active mitigation tasks required for this sprint.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5 w-full">
      <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center justify-between">
        <span>✅ Interactive Mitigation Roadmap</span>
        <span className="text-[10px] text-emerald-400 font-normal px-2 py-0.5 rounded bg-emerald-600/10 border border-emerald-500/20">
          {items.filter((i) => i.completed).length}/{items.length} resolved
        </span>
      </h3>
      <p className="text-xs text-gray-500 mb-4">
        Triage and coordinate tasks generated directly from domain agent findings.
      </p>

      <ul className="space-y-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={`flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border text-xs transition-all ${
              item.completed
                ? "border-navy-700 bg-navy-900/20 opacity-50"
                : "border-navy-600 bg-navy-900/60 hover:border-navy-500"
            }`}
          >
            <div className="flex items-start gap-3 flex-1 min-w-0 mb-2 sm:mb-0">
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => toggleComplete(item.id)}
                className="mt-0.5 rounded bg-navy-900 border-navy-600 text-emerald-500 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
              />
              <div className="min-w-0">
                <p className={`font-medium text-gray-200 ${item.completed ? "line-through text-gray-500" : ""}`}>
                  {item.text}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">{item.source}</span>
                  <span className="text-gray-600">•</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                      item.priority === "Critical"
                        ? "bg-red-950 text-red-400 border border-red-900"
                        : item.priority === "High"
                        ? "bg-orange-950 text-orange-400 border border-orange-900"
                        : "bg-blue-950 text-blue-400 border border-blue-900"
                    }`}
                  >
                    {item.priority}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <select
                value={item.assignee}
                onChange={(e) => updateAssignee(item.id, e.target.value)}
                disabled={item.completed}
                className="rounded bg-navy-900 border border-navy-600 text-gray-300 px-2 py-1 text-[11px] focus:ring-1 focus:ring-emerald-500"
              >
                <option value="Scrum Master">Scrum Master</option>
                <option value="Dev Lead">Dev Lead</option>
                <option value="Ops Lead">Ops Lead</option>
                <option value="Account Manager">Account Manager</option>
                <option value="Delivery Manager">Delivery Manager</option>
              </select>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
