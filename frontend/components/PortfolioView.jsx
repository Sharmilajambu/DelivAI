import { useState, useEffect } from "react";
import { fetchJson, API_BASE } from "../lib/api";

const CLIENTS = {
  BFSI: "Global Investment Bank",
  Healthcare: "Metro Health Systems",
  Retail: "Aura Omni-Retail",
  Manufacturing: "Apex Industrial Corp",
  Telecom: "ConnectCell Wireless",
};

export default function PortfolioView({ user, onSelectProject }) {
  const [projectStates, setProjectStates] = useState({});
  const [loading, setLoading] = useState(false);
  const [runningProjects, setRunningProjects] = useState({});
  const [auditProgress, setAuditProgress] = useState("");

  const projects = user?.assignedProjects || ["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"];

  const loadData = async () => {
    try {
      const tasks = await fetchJson("/tasks");
      const states = {};

      projects.forEach((proj) => {
        // Find latest run for this project
        const latestRun = tasks.find((t) => t.project === proj);
        
        // Count open blockers from local actions store
        let openBlockers = 0;
        try {
          const stored = localStorage.getItem(`delivai_actions_${proj}`);
          if (stored) {
            const actions = JSON.parse(stored);
            openBlockers = actions.filter((a) => a.status === "Open" || a.status === "In Progress").length;
          }
        } catch (e) {}

        states[proj] = {
          latestRun: latestRun || null,
          healthScore: latestRun?.health_score ?? null,
          riskLevel: latestRun?.risk_level ?? null,
          lastUpdated: latestRun?.created_at ? new Date(latestRun.created_at).toLocaleString() : "No audit run yet",
          blockersCount: openBlockers,
        };
      });

      setProjectStates(states);
    } catch (err) {
      console.error("Failed to load portfolio data:", err);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const handleRunAudit = async () => {
    setLoading(true);
    setAuditProgress("Starting Portfolio-Wide Delivery Audit...");
    const activeRuns = {};

    for (let i = 0; i < projects.length; i++) {
      const proj = projects[i];
      setAuditProgress(`Initiating multi-agent audit for ${proj}...`);
      
      // Get previous open actions for the project payload
      let prevActions = [];
      try {
        const stored = localStorage.getItem(`delivai_actions_${proj}`);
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
            goal: `Analyze delivery risk metrics and generate automated health assessment for ${proj}`,
            project: proj,
            priority: "high",
            previous_open_actions: prevActions
          }),
        });
        
        if (res.ok) {
          const data = await res.json();
          activeRuns[proj] = data.task_id;
          setRunningProjects(prev => ({ ...prev, [proj]: "running" }));
        }
      } catch (err) {
        console.error(`Failed to audit ${proj}:`, err);
      }
      
      // Pause slightly between requests to prevent race conditions
      await new Promise(r => setTimeout(r, 400));
    }

    setAuditProgress("Portfolio Audit running. Monitoring task progress...");
    
    // Poll all active tasks until completed
    const checkTasks = setInterval(async () => {
      try {
        const tasks = await fetchJson("/tasks");
        const statusMap = { ...runningProjects };
        let allDone = true;

        projects.forEach(proj => {
          const runId = activeRuns[proj];
          if (runId) {
            const task = tasks.find(t => t.task_id === runId);
            if (task) {
              if (["completed", "approved", "rejected", "failed"].includes(task.status)) {
                statusMap[proj] = "completed";
              } else {
                statusMap[proj] = "running";
                allDone = false;
              }
            } else {
              allDone = false;
            }
          }
        });

        setRunningProjects(statusMap);
        if (allDone) {
          clearInterval(checkTasks);
          setLoading(false);
          setAuditProgress("");
          setRunningProjects({});
          loadData();
        }
      } catch (e) {
        console.error("Error monitoring portfolio tasks:", e);
      }
    }, 3000);
  };

  const getHealthColor = (score) => {
    if (score === null) return "text-gray-500 border-gray-700 bg-gray-500/10";
    if (score >= 70) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/5";
    if (score >= 40) return "text-amber-400 border-amber-500/30 bg-amber-500/5";
    return "text-red-400 border-red-500/30 bg-red-500/5";
  };

  const getHealthSvgStroke = (score) => {
    if (score === null) return "#475569";
    if (score >= 70) return "#10b981";
    if (score >= 40) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="space-y-6 fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-700/50 pb-5">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Portfolio Delivery Cockpit</h2>
          <p className="text-xs text-gray-400 mt-1">
            Overview of client engagements under management. Last updated automatic updates are active.
          </p>
        </div>
        <div>
          <button
            onClick={handleRunAudit}
            disabled={loading}
            className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-600/15 flex items-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-3.5 h-3.5 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                Auditing Portfolio...
              </>
            ) : (
              <>
                <span>🚀</span> Run Portfolio Audit
              </>
            )}
          </button>
        </div>
      </div>

      {auditProgress && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/20 text-emerald-400 text-xs font-bold flex items-center justify-between animate-pulse">
          <span>⚙️ {auditProgress}</span>
          <span className="font-mono text-[10px] bg-emerald-600/10 px-2.5 py-0.5 rounded border border-emerald-500/20">Active Run</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((proj) => {
          const state = projectStates[proj] || {
            latestRun: null,
            healthScore: null,
            riskLevel: null,
            lastUpdated: "Loading...",
            blockersCount: 0,
          };
          const isRunning = runningProjects[proj] === "running";
          const hScore = state.healthScore;
          const healthClass = getHealthColor(hScore);
          const strokeColor = getHealthSvgStroke(hScore);
          
          return (
            <div
              key={proj}
              className={`rounded-2xl border bg-navy-800/20 backdrop-blur-sm p-5 flex flex-col justify-between transition-all duration-300 relative overflow-hidden group hover:bg-navy-800/40 ${
                isRunning ? "border-yellow-500/40 ring-1 ring-yellow-500/10" : "border-navy-700/50 hover:border-navy-600"
              }`}
            >
              {/* Top Row */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-white group-hover:text-emerald-400 transition-colors truncate">
                      {proj} Engagement
                    </h3>
                    <p className="text-[11px] text-gray-500 font-semibold mt-0.5">{CLIENTS[proj] || "Client Enterprise"}</p>
                  </div>
                  
                  {/* Circular Health Gauge */}
                  <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-navy-950"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        strokeDasharray={`${hScore ?? 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke={strokeColor}
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute text-[11px] font-extrabold text-white">
                      {hScore !== null ? `${hScore}` : "—"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${healthClass}`}>
                    Health: {hScore !== null ? `${hScore}/100` : "Unknown"}
                  </span>
                  {state.riskLevel && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      state.riskLevel === "Critical" ? "bg-red-950/40 border-red-500/20 text-red-400" :
                      state.riskLevel === "High" ? "bg-orange-950/40 border-orange-500/20 text-orange-400" :
                      state.riskLevel === "Medium" ? "bg-amber-950/40 border-amber-500/20 text-amber-400" :
                      "bg-emerald-950/40 border-emerald-500/20 text-emerald-400"
                    }`}>
                      {state.riskLevel} Risk
                    </span>
                  )}
                </div>
              </div>

              {/* Middle Metrics Row */}
              <div className="my-5 grid grid-cols-2 gap-4 border-t border-b border-navy-700/50 py-3.5">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Open Blockers</p>
                  <p className={`text-base font-extrabold mt-1 ${state.blockersCount > 0 ? "text-red-400" : "text-gray-400"}`}>
                    {state.blockersCount} {state.blockersCount > 0 ? "⚠️" : "✓"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Audit History</p>
                  <p className="text-[10px] text-gray-400 font-semibold mt-1.5 truncate" title={state.lastUpdated}>
                    {state.lastUpdated}
                  </p>
                </div>
              </div>

              {/* Bottom Actions Row */}
              <div className="flex items-center gap-3">
                {isRunning ? (
                  <div className="flex-1 flex items-center justify-center gap-2 py-2 border border-yellow-500/30 rounded-lg text-yellow-400 text-xs font-bold bg-yellow-950/10">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-yellow-500/20 border-t-yellow-500 animate-spin" />
                    Agent Audit In Progress...
                  </div>
                ) : (
                  <button
                    onClick={() => onSelectProject(proj)}
                    className="flex-1 text-center py-2.5 rounded-xl border border-navy-600 bg-navy-900/60 hover:bg-navy-800 text-xs font-bold text-gray-200 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer"
                  >
                    View Project Details →
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
