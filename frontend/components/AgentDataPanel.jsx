import { useState } from "react";

const AGENT_KEYS = [
  { key: "supervisor", label: "Supervisor Agent", icon: "🎯", description: "Goal decomposition & orchestration" },
  { key: "goal_intelligence", label: "Goal Intelligence Agent", icon: "🧠", description: "Semantic health & clarity assessment" },
  { key: "risk_analysis", label: "Risk Analysis Agent", icon: "⚡", description: "Risk register & mitigation plans" },
  { key: "kpi_metrics", label: "KPI & Metrics Agent", icon: "📊", description: "Measurable KPI frameworks" },
  { key: "timeline_milestone", label: "Timeline & Milestone Agent", icon: "📅", description: "Phase roadmap & Gantt breakdowns" },
  { key: "stakeholder_intelligence", label: "Stakeholder Intelligence Agent", icon: "👥", description: "Interest matrix & communication routines" },
  { key: "report_generator", label: "Report Generator Agent", icon: "📝", description: "Executive synthesis & PM action plan" },
];

export default function AgentDataPanel({ agentOutputs, events = [] }) {
  const [expanded, setExpanded] = useState(null);
  const [showEvents, setShowEvents] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  if (!agentOutputs || Object.keys(agentOutputs).length === 0) return null;

  return (
    <div className="w-full rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 backdrop-blur-sm shadow-md font-sans select-none">
      <div className="flex items-center justify-between mb-4 border-b border-navy-800 pb-3">
        <div>
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest flex items-center gap-2">
            <span>⚙️</span> Agent Intelligence Feed
          </h3>
          <p className="text-[10px] text-gray-500 font-semibold mt-0.5">
            Inspect individual agent reasoning blocks, derived plans, and technical analysis.
          </p>
        </div>
        <button
          onClick={() => setShowEvents(!showEvents)}
          className="text-xs text-emerald-400 hover:text-emerald-300 font-medium px-3 py-1.5 rounded-lg border border-navy-700 hover:border-emerald-500/20 hover:bg-emerald-500/5 transition-colors cursor-pointer"
        >
          {showEvents ? "Hide" : "Show"} Live Execution Logs ({events.length})
        </button>
      </div>

      {showEvents && (
        <div className="mb-4 max-h-40 overflow-y-auto space-y-1.5 rounded-lg bg-navy-900/40 p-3 border border-navy-700/50 scrollbar-thin">
          {events.map((e, i) => (
            <div key={i} className="text-[11px] flex gap-2.5 items-start">
              <span className="text-gray-600 shrink-0 font-mono font-medium">
                {e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : ""}
              </span>
              <span className={
                e.level === "error" ? "text-red-400 font-medium" :
                e.level === "success" ? "text-emerald-400 font-medium" :
                e.level === "warning" ? "text-amber-400 font-medium" : "text-gray-400"
              }>
                {e.message}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Grid of Agent Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {AGENT_KEYS.map(({ key, label, icon, description }) => {
          const data = agentOutputs[key];
          if (!data) return null;
          const isOpen = expanded === key;
          
          return (
            <button
              key={key}
              onClick={() => {
                setExpanded(isOpen ? null : key);
                setShowRawJson(false);
              }}
              className={`text-left rounded-xl border p-4 transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                isOpen
                  ? "border-emerald-500/30 bg-emerald-500/5 shadow-md shadow-emerald-500/5"
                  : "border-navy-700/50 bg-navy-900/30 hover:border-navy-600 hover:bg-navy-900/50"
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{icon}</span>
                  <p className="text-xs font-bold text-gray-200">{label}</p>
                </div>
                <p className="text-[10px] text-gray-500 mt-1 font-medium leading-tight">{description}</p>
              </div>
              
              <div className="flex items-center justify-between mt-4 text-[10px] text-gray-400 font-semibold border-t border-navy-800/50 pt-2 w-full">
                <span>{isOpen ? "Collapse Details" : "Read Summary"}</span>
                <span className="text-gray-600">&rarr;</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded detail box */}
      {expanded && agentOutputs[expanded] && (
        <div className="mt-4 p-5 rounded-xl bg-navy-900/50 border border-navy-700/50 transition-all duration-300">
          <div className="flex items-center justify-between border-b border-navy-800 pb-2 mb-3">
            <h4 className="text-xs font-bold text-gray-200 uppercase tracking-widest flex items-center gap-1.5">
              <span>{AGENT_KEYS.find((a) => a.key === expanded)?.icon}</span>
              {AGENT_KEYS.find((a) => a.key === expanded)?.label} Report telemetry
            </h4>
            <button
              onClick={() => setShowRawJson(!showRawJson)}
              className="text-[10px] text-gray-500 hover:text-gray-300 font-semibold px-2 py-1 rounded bg-navy-900 border border-navy-700 cursor-pointer"
            >
              {showRawJson ? "Show Formatted Findings" : "View Raw JSON Payload"}
            </button>
          </div>

          {!showRawJson ? (
            <div className="space-y-4 text-xs">
              {/* Plain English Summary */}
              <div>
                <h5 className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1">
                  📢 What this means for your goal
                </h5>
                <p className="text-gray-300 leading-relaxed bg-emerald-950/5 p-3 rounded-lg border border-emerald-900/20">
                  {agentOutputs[expanded].plainEnglishSummary || "No simple translation provided."}
                </p>
              </div>

              {/* Actionable Insights */}
              <div>
                <h5 className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1">
                  ⚡ Actionable Recommendations
                </h5>
                {agentOutputs[expanded].actionableInsights && agentOutputs[expanded].actionableInsights.length > 0 ? (
                  <ul className="list-disc list-inside space-y-1.5 pl-1">
                    {agentOutputs[expanded].actionableInsights.map((insight, i) => (
                      <li key={i} className="text-gray-300 leading-relaxed font-semibold">
                        {insight}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500 italic">No specific recommendations provided.</p>
                )}
              </div>

              {/* Reasoning thoughts */}
              <div>
                <h5 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                  🧠 Expert LLM Reasoning
                </h5>
                <p className="text-gray-400 leading-relaxed bg-navy-950/40 p-3 rounded-lg border border-navy-800 italic">
                  &ldquo;{agentOutputs[expanded].reasoning || "Analyzing scope and mapping objectives..."}&rdquo;
                </p>
              </div>

              {/* Confidence and Telemetry details */}
              <div className="grid grid-cols-3 gap-4 border-t border-navy-800 pt-3">
                <div>
                  <h5 className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Confidence Rate</h5>
                  <p className="text-base font-black text-emerald-400">{Math.round((agentOutputs[expanded].confidence || 0.9) * 100)}%</p>
                </div>
                <div>
                  <h5 className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Tokens Consumed</h5>
                  <p className="text-base font-black text-blue-400">{agentOutputs[expanded].tokensUsed || "—"}</p>
                </div>
                <div>
                  <h5 className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Assessment Date</h5>
                  <p className="text-[11px] font-mono text-gray-400 mt-1">
                    {agentOutputs[expanded].timestamp ? new Date(agentOutputs[expanded].timestamp).toLocaleDateString() : "—"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <pre className="p-4 rounded-lg bg-navy-950 text-[10px] font-mono text-gray-400 overflow-x-auto max-h-64 overflow-y-auto border border-navy-800 scrollbar-thin">
              {JSON.stringify(agentOutputs[expanded], null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
