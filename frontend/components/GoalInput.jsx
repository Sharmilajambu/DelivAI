import { useEffect, useState } from "react";
import { API_BASE, fetchJson } from "../lib/api";

const PRESETS = [
  "Prepare Q3 status report for the BFSI engagement",
  "Weekly delivery health check for Healthcare portal",
  "Black Friday readiness assessment for Retail omni-channel",
  "Executive steering committee briefing — all open risks",
];

export default function GoalInput({ onTaskStarted, project, setProject, suggestedGoal, onSuggestedGoalConsumed }) {
  const [goal, setGoal] = useState(PRESETS[0]);
  const [priority, setPriority] = useState("normal");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Drag & Drop / File attachments state
  const [attachments, setAttachments] = useState([]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (suggestedGoal) { setGoal(suggestedGoal); onSuggestedGoalConsumed?.(); }
  }, [suggestedGoal]);

  useEffect(() => {
    fetchJson("/projects")
      .then((data) => setProjects(data.projects || []))
      .catch(() => setProjects([{ id: "BFSI" }, { id: "Healthcare" }, { id: "Retail" }]));
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    processFiles(files);
  };

  const processFiles = (files) => {
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachments((prev) => {
          // Prevent duplicates by filename
          if (prev.some((p) => p.filename === file.name)) return prev;
          return [
            ...prev,
            {
              filename: file.name,
              content: event.target.result,
              size: file.size,
            },
          ];
        });
      };
      reader.readAsText(file);
    });
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!goal.trim()) return;

    setLoading(true);
    setError(null);

    // Format attachments payload
    const attachmentsPayload = attachments.map((att) => ({
      filename: att.filename,
      content: att.content,
    }));

    // Get previous open actions for this project
    let prevActions = [];
    try {
      const stored = localStorage.getItem(`delivai_actions_${project}`);
      if (stored) {
        prevActions = JSON.parse(stored)
          .filter(a => a.status === "Open" || a.status === "In Progress")
          .map(a => ({
            description: a.description,
            priority: a.priority,
            dueDate: a.dueDate,
            status: a.status
          }));
      }
    } catch (e) {}

    try {
      const res = await fetch(`${API_BASE}/run-agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal: goal.trim(),
          project,
          priority,
          attachments: attachmentsPayload.length > 0 ? attachmentsPayload : undefined,
          previous_open_actions: prevActions,
        }),
      });

      if (!res.ok) throw new Error("Failed to start agent pipeline");

      const data = await res.json();
      onTaskStarted(data.task_id);
      setAttachments([]); // Clear attachments on launch
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full rounded-xl border p-6 backdrop-blur-sm shadow-sm transition-all duration-300 relative ${
        dragging 
          ? "border-emerald-500 bg-emerald-950/25 ring-2 ring-emerald-500/20 shadow-lg shadow-emerald-500/5" 
          : "border-navy-700/50 bg-navy-800/20"
      }`}
    >
      {dragging && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-navy-950/80 backdrop-blur-xs rounded-xl border border-emerald-500 pointer-events-none">
          <div className="text-center space-y-2">
            <span className="text-3xl animate-bounce block">📥</span>
            <p className="text-sm font-bold text-emerald-400">Drop files or emails here</p>
            <p className="text-[10px] text-gray-500">We will parse their content for report context</p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Project Manager Goal</label>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-600/10 text-emerald-400 border border-emerald-500/20">
          6-Agent Intelligence Pipeline
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setGoal(p)}
            className="text-xs px-3 py-1.5 rounded-full border border-navy-600 text-gray-400 hover:border-emerald-600/50 hover:text-emerald-400 transition-colors"
          >
            {p.length > 45 ? p.slice(0, 45) + "…" : p}
          </button>
        ))}
      </div>

      <textarea
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        rows={3}
        className="w-full rounded-lg bg-navy-900 border border-navy-600 text-gray-100 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder-gray-500 resize-none"
        placeholder="Enter your delivery goal..."
      />

      {/* Drag & Drop Hint & Attachments display */}
      <div className="mt-3 space-y-3">
        {attachments.length > 0 ? (
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Reference Context ({attachments.length})</label>
            <div className="flex flex-wrap gap-2">
              {attachments.map((att, i) => (
                <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-navy-950/80 border border-navy-700/60 text-xs">
                  <span className="text-emerald-400 text-xs">📄</span>
                  <span className="text-gray-300 font-medium truncate max-w-[150px]">{att.filename}</span>
                  <span className="text-[9px] text-gray-500">({(att.size / 1024).toFixed(1)} KB)</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(i)}
                    className="text-red-400 hover:text-red-300 ml-1 font-bold text-sm leading-none focus:outline-none"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between border border-dashed border-navy-700 rounded-lg p-3 bg-navy-950/30">
            <div className="text-[11px] text-gray-500 flex items-center gap-2">
              <span>📥</span>
              <span>Drag & drop relevant emails/files here or</span>
              <label className="text-emerald-400 hover:text-emerald-300 underline cursor-pointer">
                browse files
                <input 
                  type="file" 
                  multiple 
                  onChange={handleFileSelect} 
                  className="hidden" 
                />
              </label>
            </div>
            <span className="text-[9px] text-gray-600">Supports .txt, .eml, .csv</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Engagement</label>
          <select
            value={project}
            onChange={(e) => setProject(e.target.value)}
            className="w-full rounded-lg bg-navy-900 border border-navy-600 text-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name || p.id}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full rounded-lg bg-navy-900 border border-navy-600 text-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500"
          >
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading || !goal.trim()}
            className="w-full px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold transition-all hover:shadow-lg hover:shadow-emerald-600/20"
          >
            {loading ? "Launching Pipeline…" : "Run Agent Pipeline"}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
    </form>
  );
}

