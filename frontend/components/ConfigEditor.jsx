import { useState, useEffect } from "react";
import { API_BASE, fetchJson } from "../lib/api";

export default function ConfigEditor({ activeProject, onClose }) {
  const [configs, setConfigs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Form State
  const [jiraSprint, setJiraSprint] = useState("");
  const [jiraCompleted, setJiraCompleted] = useState(0);
  const [jiraOpen, setJiraOpen] = useState(0);
  const [jiraVelocity, setJiraVelocity] = useState(0);
  const [jiraPrevVelocity, setJiraPrevVelocity] = useState(0);
  const [jiraBlockers, setJiraBlockers] = useState("");
  const [jiraCommittedSP, setJiraCommittedSP] = useState(0);
  const [jiraCompletedSP, setJiraCompletedSP] = useState(0);

  const [snowOpen, setSnowOpen] = useState(0);
  const [snowCritical, setSnowCritical] = useState(0);
  const [snowHigh, setSnowHigh] = useState(0);
  const [snowMedium, setSnowMedium] = useState(0);
  const [snowSlaBreached, setSnowSlaBreached] = useState(false);
  const [snowSlaCompliance, setSnowSlaCompliance] = useState(100);
  const [snowBreachDetail, setSnowBreachDetail] = useState("");

  const [emailSentiment, setEmailSentiment] = useState(0.5);
  const [emailUnread, setEmailUnread] = useState(0);
  const [emailThreads, setEmailThreads] = useState([]);

  useEffect(() => {
    setLoading(true);
    fetchJson("/mock/projects/configs")
      .then((data) => {
        setConfigs(data);
        const projData = data[activeProject] || data["BFSI"];
        if (projData) {
          loadProjectFields(projData);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch configs", err);
        setLoading(false);
      });
  }, [activeProject]);

  const loadProjectFields = (projData) => {
    const j = projData.jira || {};
    setJiraSprint(j.sprint || "");
    setJiraCompleted(j.completed_tasks || 0);
    setJiraOpen(j.open_tasks || 0);
    setJiraVelocity(j.velocity || 0);
    setJiraPrevVelocity(j.previous_velocity || 0);
    setJiraBlockers((j.blockers || []).join(", "));
    setJiraCommittedSP(j.story_points_committed || 0);
    setJiraCompletedSP(j.story_points_completed || 0);

    const s = projData.snow || {};
    setSnowOpen(s.open_incidents || 0);
    setSnowCritical(s.critical || 0);
    setSnowHigh(s.high || 0);
    setSnowMedium(s.medium || 0);
    setSnowSlaBreached(s.sla_breached || false);
    setSnowSlaCompliance(s.sla_compliance_pct || 100);
    setSnowBreachDetail(s.breach_detail || "");

    const e = projData.email || {};
    setEmailSentiment(e.sentiment_score || 0.5);
    setEmailUnread(e.unread_count || 0);
    setEmailThreads(e.threads || []);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const updatedConfig = {
      jira: {
        project: activeProject === "BFSI" ? "BFSI-Q3" : activeProject === "Healthcare" ? "HC-Portal" : "RTL-Omni",
        sprint: jiraSprint,
        completed_tasks: parseInt(jiraCompleted),
        open_tasks: parseInt(jiraOpen),
        blockers: jiraBlockers.split(",").map((s) => s.trim()).filter((s) => s),
        velocity: parseInt(jiraVelocity),
        previous_velocity: parseInt(jiraPrevVelocity),
        velocity_history: configs[activeProject]?.jira?.velocity_history || [20, 22, 24],
        burndown_remaining: configs[activeProject]?.jira?.burndown_remaining || [40, 30, 20],
        team_members: configs[activeProject]?.jira?.team_members || 10,
        story_points_committed: parseInt(jiraCommittedSP),
        story_points_completed: parseInt(jiraCompletedSP),
      },
      snow: {
        project: activeProject,
        open_incidents: parseInt(snowOpen),
        critical: parseInt(snowCritical),
        high: parseInt(snowHigh),
        medium: parseInt(snowMedium),
        sla_breached: snowSlaBreached,
        breach_detail: snowBreachDetail || null,
        incidents: configs[activeProject]?.snow?.incidents || [],
        mttr_hours: configs[activeProject]?.snow?.mttr_hours || 4.5,
        sla_compliance_pct: parseInt(snowSlaCompliance),
      },
      email: {
        threads: emailThreads,
        sentiment_score: parseFloat(emailSentiment),
        unread_count: parseInt(emailUnread),
      },
    };

    try {
      const res = await fetch(`${API_BASE}/mock/projects/${activeProject}/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedConfig),
      });
      if (!res.ok) throw new Error("Failed to save config");
      setMessage("Configuration updated successfully!");
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setMessage(`Error saving configuration: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8 text-gray-400">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-emerald-400 mr-3"></div>
        Loading configuration metrics...
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-2xl border border-navy-600 bg-navy-800 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-white text-xl"
        >
          &times;
        </button>

        <h3 className="text-xl font-bold text-white mb-1">
          Simulation Control Panel: <span className="text-emerald-400">{activeProject}</span>
        </h3>
        <p className="text-xs text-gray-400 mb-6">
          Adjust the JIRA, ServiceNow, and Email variables to simulate different delivery conditions.
        </p>

        <form onSubmit={handleSave} className="space-y-6">
          {/* JIRA SECTION */}
          <div className="p-4 rounded-xl border border-navy-700 bg-navy-900/40">
            <h4 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span>📋</span> Jira Sprint Configuration
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Sprint Name</label>
                <input
                  type="text"
                  value={jiraSprint}
                  onChange={(e) => setJiraSprint(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Completed Tasks</label>
                <input
                  type="number"
                  value={jiraCompleted}
                  onChange={(e) => setJiraCompleted(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Open Tasks</label>
                <input
                  type="number"
                  value={jiraOpen}
                  onChange={(e) => setJiraOpen(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Velocity (points)</label>
                <input
                  type="number"
                  value={jiraVelocity}
                  onChange={(e) => setJiraVelocity(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Prior Velocity</label>
                <input
                  type="number"
                  value={jiraPrevVelocity}
                  onChange={(e) => setJiraPrevVelocity(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Story Points Comm.</label>
                <input
                  type="number"
                  value={jiraCommittedSP}
                  onChange={(e) => setJiraCommittedSP(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Story Points Compl.</label>
                <input
                  type="number"
                  value={jiraCompletedSP}
                  onChange={(e) => setJiraCompletedSP(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div className="col-span-2 sm:col-span-4">
                <label className="text-xs text-gray-500 mb-1 block">Blockers (comma-separated)</label>
                <input
                  type="text"
                  value={jiraBlockers}
                  onChange={(e) => setJiraBlockers(e.target.value)}
                  placeholder="e.g. API integration delayed, Vendor API change"
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
            </div>
          </div>

          {/* SERVICENOW SECTION */}
          <div className="p-4 rounded-xl border border-navy-700 bg-navy-900/40">
            <h4 className="text-sm font-semibold text-orange-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span>🛡️</span> ServiceNow Incidents Configuration
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Open Incidents</label>
                <input
                  type="number"
                  value={snowOpen}
                  onChange={(e) => setSnowOpen(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Critical (P1)</label>
                <input
                  type="number"
                  value={snowCritical}
                  onChange={(e) => setSnowCritical(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">High (P2)</label>
                <input
                  type="number"
                  value={snowHigh}
                  onChange={(e) => setSnowHigh(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Medium (P3)</label>
                <input
                  type="number"
                  value={snowMedium}
                  onChange={(e) => setSnowMedium(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">SLA Compliance (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={snowSlaCompliance}
                  onChange={(e) => setSnowSlaCompliance(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={snowSlaBreached}
                    onChange={(e) => setSnowSlaBreached(e.target.checked)}
                    className="rounded bg-navy-900 border-navy-600 text-emerald-500 focus:ring-emerald-500"
                  />
                  SLA Breached
                </label>
              </div>
              <div className="col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">Breach Detail</label>
                <input
                  type="text"
                  value={snowBreachDetail}
                  onChange={(e) => setSnowBreachDetail(e.target.value)}
                  placeholder="e.g. P2 incident open for 6 days"
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
            </div>
          </div>

          {/* EMAIL SECTION */}
          <div className="p-4 rounded-xl border border-navy-700 bg-navy-900/40">
            <h4 className="text-sm font-semibold text-purple-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span>✉️</span> Email & Stakeholder Sentiment
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="col-span-2">
                <label className="text-xs text-gray-500 mb-1 block">
                  Stakeholder Sentiment: {Math.round(emailSentiment * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={emailSentiment}
                  onChange={(e) => setEmailSentiment(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Unread Counts</label>
                <input
                  type="number"
                  value={emailUnread}
                  onChange={(e) => setEmailUnread(e.target.value)}
                  className="w-full rounded bg-navy-900 border border-navy-600 px-3 py-1.5 text-sm text-gray-200"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-navy-700">
            {message && (
              <p className={`text-sm ${message.includes("Error") ? "text-red-400" : "text-emerald-400"}`}>
                {message}
              </p>
            )}
            <div className="flex gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-lg border border-navy-600 text-gray-400 hover:text-white transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50 transition-all text-sm"
              >
                {saving ? "Saving Changes..." : "Save Configuration"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
