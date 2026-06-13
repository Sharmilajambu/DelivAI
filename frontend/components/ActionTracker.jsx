import { useState, useEffect } from "react";
import { getActions, saveActions } from "../utils/actionStore";

const ASSIGNEES = [
  "Delivery Manager",
  "Scrum Master",
  "Tech Lead",
  "DevOps Lead",
  "QA Lead",
  "Senior Developer",
  "Product Owner",
];

const PRIORITIES = ["High", "Medium", "Low"];
const COLUMNS = [
  { id: "Open", title: "To Do", bg: "bg-navy-900/35 border-navy-700/50" },
  { id: "In Progress", title: "In Progress", bg: "bg-navy-900/35 border-navy-700/50" },
  { id: "Done", title: "Resolved", bg: "bg-emerald-950/5 border-emerald-900/10" },
];

export default function ActionTracker({ project }) {
  const [actions, setActions] = useState([]);
  const [newActionText, setNewActionText] = useState("");
  const [newActionPriority, setNewActionPriority] = useState("Medium");
  const [newActionAssignee, setNewActionAssignee] = useState(ASSIGNEES[0]);
  const [newActionDueDate, setNewActionDueDate] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    if (project) {
      setActions(getActions(project));
    }
  }, [project]);

  const updateActionsState = (newActions) => {
    setActions(newActions);
    saveActions(project, newActions);
  };

  const handleDragStart = (e, cardId) => {
    e.dataTransfer.setData("text/plain", cardId);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const updated = actions.map((a) => (a.id === id ? { ...a, status: targetStatus } : a));
    updateActionsState(updated);
  };

  const updateCardField = (id, field, value) => {
    const updated = actions.map((a) => (a.id === id ? { ...a, [field]: value } : a));
    updateActionsState(updated);
  };

  const handleAddAction = (e) => {
    e.preventDefault();
    if (!newActionText.trim()) return;

    const newAct = {
      id: `manual-action-${Date.now()}`,
      description: newActionText.trim(),
      priority: newActionPriority,
      assignee: newActionAssignee,
      dueDate: newActionDueDate || new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0],
      status: "Open",
      createdFromTaskId: "Manual",
    };

    updateActionsState([newAct, ...actions]);
    setNewActionText("");
    setIsAdding(false);
  };

  const handleDelete = (id) => {
    const updated = actions.filter((a) => a.id !== id);
    updateActionsState(updated);
  };

  // Stats calculation
  const totalCount = actions.length;
  const completedCount = actions.filter((a) => a.status === "Done").length;
  const todayStr = new Date().toISOString().split("T")[0];
  
  // Overdue actions: Open or In Progress with a due date prior to today
  const overdueCount = actions.filter(
    (a) => (a.status === "Open" || a.status === "In Progress") && a.dueDate && a.dueDate < todayStr
  ).length;

  return (
    <div className="space-y-5 w-full fade-in">
      {/* Stats Summary Bar */}
      <div className="grid grid-cols-3 gap-4 bg-navy-800/15 border border-navy-700/50 p-4 rounded-xl backdrop-blur-md">
        <div className="text-center">
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Total Action Items</p>
          <p className="text-xl font-black text-white mt-0.5">{totalCount}</p>
        </div>
        <div className="text-center border-l border-r border-navy-700/50">
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Resolved This Sprint</p>
          <p className="text-xl font-black text-emerald-400 mt-0.5">{completedCount}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Overdue Actions</p>
          <p className={`text-xl font-black mt-0.5 ${overdueCount > 0 ? "text-red-400" : "text-gray-400"}`}>
            {overdueCount} {overdueCount > 0 && "🚨"}
          </p>
        </div>
      </div>

      {/* Header and Add Action Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest">📋 Mitigation Kanban Roadmap</h3>
          <p className="text-[10px] text-gray-500 font-medium mt-0.5">Drag cards or use dropdown menus to coordinate sprint remediations.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-3.5 py-1.5 rounded-lg border border-navy-600 bg-navy-800/60 text-gray-300 hover:text-emerald-400 hover:border-emerald-500/20 text-xs font-bold transition-all cursor-pointer"
        >
          {isAdding ? "Cancel" : "＋ Create Task"}
        </button>
      </div>

      {/* Add Action Form Inline */}
      {isAdding && (
        <form onSubmit={handleAddAction} className="p-4 rounded-xl border border-navy-600 bg-navy-900/40 space-y-3">
          <div>
            <label className="text-[10px] font-bold text-gray-500 uppercase">Task Description</label>
            <input
              type="text"
              required
              placeholder="e.g. Schedule database health check with Lead Architect"
              value={newActionText}
              onChange={(e) => setNewActionText(e.target.value)}
              className="w-full mt-1 rounded-lg bg-navy-900 border border-navy-600 px-3 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase">Priority</label>
              <select
                value={newActionPriority}
                onChange={(e) => setNewActionPriority(e.target.value)}
                className="w-full mt-1 rounded-lg bg-navy-900 border border-navy-600 px-2.5 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase">Assignee</label>
              <select
                value={newActionAssignee}
                onChange={(e) => setNewActionAssignee(e.target.value)}
                className="w-full mt-1 rounded-lg bg-navy-900 border border-navy-600 px-2.5 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500"
              >
                {ASSIGNEES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-gray-500 uppercase">Due Date</label>
              <input
                type="date"
                value={newActionDueDate}
                onChange={(e) => setNewActionDueDate(e.target.value)}
                className="w-full mt-1 rounded-lg bg-navy-900 border border-navy-600 px-2.5 py-1.5 text-xs text-gray-200 outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
          >
            Add to Roadmap
          </button>
        </form>
      )}

      {/* Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {COLUMNS.map((col) => {
          const colActions = actions.filter((a) => a.status === col.id);
          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-2xl border p-4 flex flex-col min-h-[400px] ${col.bg}`}
            >
              <div className="flex items-center justify-between mb-4 border-b border-navy-800 pb-2">
                <h4 className="text-xs font-bold text-gray-200 uppercase tracking-widest flex items-center gap-1.5">
                  {col.title}
                </h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-navy-800 text-gray-400 font-bold border border-navy-700">
                  {colActions.length}
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {colActions.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-gray-600 text-[10px] py-10 italic">
                    Drop tasks here
                  </div>
                ) : (
                  colActions.map((card) => {
                    const isOverdue =
                      (card.status === "Open" || card.status === "In Progress") &&
                      card.dueDate &&
                      card.dueDate < todayStr;

                    return (
                      <div
                        key={card.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, card.id)}
                        className={`rounded-xl border bg-navy-800/40 hover:bg-navy-800/60 p-4 transition-all duration-200 cursor-grab active:cursor-grabbing space-y-3 relative group ${
                          isOverdue
                            ? "border-red-500/30 shadow-md shadow-red-950/10"
                            : "border-navy-700/50 hover:border-navy-600"
                        }`}
                      >
                        {/* Title and delete */}
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs text-gray-200 font-medium leading-relaxed">
                            {card.description}
                          </p>
                          <button
                            onClick={() => handleDelete(card.id)}
                            className="opacity-0 group-hover:opacity-150 text-gray-500 hover:text-red-400 text-xs transition-opacity font-bold cursor-pointer"
                            title="Delete task"
                          >
                            ✕
                          </button>
                        </div>

                        {/* Priority and overdue badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${
                              card.priority === "High"
                                ? "bg-red-500/10 text-red-400 border-red-500/20"
                                : card.priority === "Medium"
                                ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                                : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                            }`}
                          >
                            {card.priority}
                          </span>
                          {isOverdue && (
                            <span className="text-[9px] font-extrabold uppercase bg-red-600 text-white px-1.5 py-0.2 rounded border border-red-500 animate-pulse">
                              OVERDUE 🚨
                            </span>
                          )}
                          {card.createdFromTaskId && card.createdFromTaskId !== "Manual" && (
                            <span className="text-[8px] font-mono text-gray-600 bg-navy-950 px-1 py-0.2 rounded">
                              ID: {card.createdFromTaskId.slice(0, 5)}
                            </span>
                          )}
                        </div>

                        {/* Assignee & Date Picker */}
                        <div className="space-y-2 border-t border-navy-800/50 pt-3 text-[10px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-500 font-semibold">Assignee:</span>
                            <select
                              value={card.assignee || "Delivery Manager"}
                              onChange={(e) => updateCardField(card.id, "assignee", e.target.value)}
                              className="bg-navy-900 border border-navy-700/60 rounded px-1.5 py-0.5 text-gray-300 font-semibold outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {ASSIGNEES.map((asg) => (
                                <option key={asg} value={asg}>{asg}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-500 font-semibold">Due Date:</span>
                            <input
                              type="date"
                              value={card.dueDate || ""}
                              onChange={(e) => updateCardField(card.id, "dueDate", e.target.value)}
                              className="bg-navy-900 border border-navy-700/60 rounded px-1.5 py-0.5 text-gray-300 font-semibold outline-none focus:border-emerald-500 cursor-pointer"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-gray-500 font-semibold">Status:</span>
                            <select
                              value={card.status}
                              onChange={(e) => updateCardField(card.id, "status", e.target.value)}
                              className="bg-navy-900 border border-navy-700/60 rounded px-1.5 py-0.5 text-gray-300 font-semibold outline-none focus:border-emerald-500 cursor-pointer"
                            >
                              {COLUMNS.map((col) => (
                                <option key={col.id} value={col.id}>{col.title}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
