import { useEffect, useState } from "react";
import { API_BASE, fetchJson } from "../lib/api";

const PRESETS = [
  "Prepare Q3 status report for the BFSI engagement",
  "Weekly delivery health check for Healthcare portal",
  "Black Friday readiness assessment for Retail omni-channel",
  "Executive steering committee briefing — all open risks",
];

export default function GoalInput({ onTaskStarted, onReportGenerated, project, setProject, suggestedGoal, onSuggestedGoalConsumed }) {
  const [goal, setGoal] = useState(PRESETS[0]);
  const [priority, setPriority] = useState("normal");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Data input states for Jira, ServiceNow, and Emails
  const [jiraTasks, setJiraTasks] = useState([
    { task_name: "", assignee: "", status: "To Do", story_points: 0 }
  ]);
  const [incidents, setIncidents] = useState([
    { incident_id: "", description: "", severity: "P3", status: "Open" }
  ]);
  const [emailText, setEmailText] = useState("");

  const addJiraRow = () => {
    setJiraTasks([...jiraTasks, { task_name: "", assignee: "", status: "To Do", story_points: 0 }]);
  };
  const clearJiraTasks = () => setJiraTasks([]);
  const removeJiraRow = (idx) => setJiraTasks(jiraTasks.filter((_, i) => i !== idx));
  const updateJiraTask = (idx, field, value) => {
    const updated = [...jiraTasks];
    updated[idx][field] = value;
    setJiraTasks(updated);
  };

  const addIncidentRow = () => {
    setIncidents([...incidents, { incident_id: "", description: "", severity: "P3", status: "Open" }]);
  };
  const clearIncidents = () => setIncidents([]);
  const removeIncidentRow = (idx) => setIncidents(incidents.filter((_, i) => i !== idx));
  const updateIncident = (idx, field, value) => {
    const updated = [...incidents];
    updated[idx][field] = value;
    setIncidents(updated);
  };

  const handleEmailFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setEmailText(event.target.result);
      };
      reader.readAsText(file);
    }
  };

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

    const payload = {
      prompt: goal.trim(),
      jira_tasks: jiraTasks.filter(t => t.task_name.trim() !== ""),
      incidents: incidents.filter(i => i.incident_id.trim() !== ""),
      emails: emailText.trim(),
    };

    try {
      const res = await fetch(`${API_BASE}/api/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to run DelivAI pipeline");

      const data = await res.json();
      if (onReportGenerated) {
        onReportGenerated(data);
      }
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

      {/* Configure Agent Data Inputs */}
      <div className="mb-6 space-y-6 mt-6">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-navy-700/60 pb-2">Configure Agent Inputs</h3>
        
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Panel A - Jira Tasks Table */}
          <div className="bg-navy-950/40 p-4 rounded-xl border border-navy-700/50 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Sprint Tasks (Jira)</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addJiraRow}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600/20 transition-all cursor-pointer"
                >
                  + Add Row
                </button>
                <button
                  type="button"
                  onClick={clearJiraTasks}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-red-600/10 text-red-400 border border-red-500/20 hover:bg-red-600/20 transition-all cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto max-h-48 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-navy-800 text-gray-500 font-semibold">
                    <th className="pb-2 pr-2">Task Name</th>
                    <th className="pb-2 pr-2 w-24">Assignee</th>
                    <th className="pb-2 pr-2 w-28">Status</th>
                    <th className="pb-2 w-16">Points</th>
                    <th className="pb-2 w-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-800/40">
                  {jiraTasks.map((task, idx) => (
                    <tr key={idx} className="hover:bg-navy-900/20">
                      <td className="py-1 pr-2">
                        <input
                          type="text"
                          value={task.task_name}
                          onChange={(e) => updateJiraTask(idx, "task_name", e.target.value)}
                          placeholder="Task Name"
                          className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-emerald-500"
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <input
                          type="text"
                          value={task.assignee}
                          onChange={(e) => updateJiraTask(idx, "assignee", e.target.value)}
                          placeholder="Assignee"
                          className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-emerald-500"
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <select
                          value={task.status}
                          onChange={(e) => updateJiraTask(idx, "status", e.target.value)}
                          className="w-full bg-navy-900 border border-navy-700 rounded px-1.5 py-1 text-[11px] text-white outline-none focus:border-emerald-500"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Done">Done</option>
                          <option value="Blocked">Blocked</option>
                        </select>
                      </td>
                      <td className="py-1 pr-2">
                        <input
                          type="number"
                          value={task.story_points || ""}
                          onChange={(e) => updateJiraTask(idx, "story_points", parseInt(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-emerald-500"
                        />
                      </td>
                      <td className="py-1 text-center">
                        <button
                          type="button"
                          onClick={() => removeJiraRow(idx)}
                          className="text-red-400 hover:text-red-300 font-bold text-sm"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                  {jiraTasks.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-4 text-center text-gray-500 italic text-[11px]">
                        No tasks added. Mock data will be simulated.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* Panel B - ServiceNow Incidents Table */}
          <div className="bg-navy-950/40 p-4 rounded-xl border border-navy-700/50 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Incidents (ServiceNow)</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addIncidentRow}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600/20 transition-all cursor-pointer"
                >
                  + Add Row
                </button>
                <button
                  type="button"
                  onClick={clearIncidents}
                  className="px-2.5 py-1 text-[10px] font-bold rounded bg-red-600/10 text-red-400 border border-red-500/20 hover:bg-red-600/20 transition-all cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto max-h-48 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-navy-800 text-gray-500 font-semibold">
                    <th className="pb-2 pr-2 w-24">Incident ID</th>
                    <th className="pb-2 pr-2">Description</th>
                    <th className="pb-2 pr-2 w-16">Severity</th>
                    <th className="pb-2 pr-2 w-28">Status</th>
                    <th className="pb-2 w-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-800/40">
                  {incidents.map((inc, idx) => (
                    <tr key={idx} className="hover:bg-navy-900/20">
                      <td className="py-1 pr-2">
                        <input
                          type="text"
                          value={inc.incident_id}
                          onChange={(e) => updateIncident(idx, "incident_id", e.target.value)}
                          placeholder="INC00123"
                          className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-emerald-500 font-mono"
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <input
                          type="text"
                          value={inc.description}
                          onChange={(e) => updateIncident(idx, "description", e.target.value)}
                          placeholder="Description"
                          className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-emerald-500"
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <select
                          value={inc.severity}
                          onChange={(e) => updateIncident(idx, "severity", e.target.value)}
                          className="w-full bg-navy-900 border border-navy-700 rounded px-1.5 py-1 text-[11px] text-white outline-none focus:border-emerald-500"
                        >
                          <option value="P1">P1</option>
                          <option value="P2">P2</option>
                          <option value="P3">P3</option>
                          <option value="P4">P4</option>
                        </select>
                      </td>
                      <td className="py-1 pr-2">
                        <select
                          value={inc.status}
                          onChange={(e) => updateIncident(idx, "status", e.target.value)}
                          className="w-full bg-navy-900 border border-navy-700 rounded px-1.5 py-1 text-[11px] text-white outline-none focus:border-emerald-500"
                        >
                          <option value="Open">Open</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </td>
                      <td className="py-1 text-center">
                        <button
                          type="button"
                          onClick={() => removeIncidentRow(idx)}
                          className="text-red-400 hover:text-red-300 font-bold text-sm"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                  {incidents.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-4 text-center text-gray-500 italic text-[11px]">
                        No incidents added. Mock data will be simulated.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        
        {/* Panel C - Email/Communication Input */}
        <div className="bg-navy-950/40 p-4 rounded-xl border border-navy-700/50 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Client Emails / Communications</label>
            <label className="px-2.5 py-1 text-[10px] font-bold rounded bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600/20 transition-all cursor-pointer">
              Upload .txt / .eml File
              <input
                type="file"
                accept=".txt,.eml"
                onChange={handleEmailFileUpload}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            rows={3}
            className="w-full rounded-lg bg-navy-900 border border-navy-600 text-gray-100 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder-gray-500 resize-none text-xs"
            placeholder="Paste email content or communication summaries here..."
          />
        </div>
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
            className="w-full px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold transition-all hover:shadow-lg hover:shadow-emerald-600/20 cursor-pointer"
          >
            {loading ? "Launching Pipeline…" : "Run DelivAI"}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
    </form>
  );
}
