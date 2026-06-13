import { useState, useEffect } from "react";
import { getHistory } from "../utils/historyStore";

export default function CompareRuns({ project, currentRun, isOpen, onClose }) {
  const [prevRun, setPrevRun] = useState(null);

  useEffect(() => {
    if (project && currentRun) {
      const history = getHistory(project);
      // Find the run right before the current run in history
      const idx = history.findIndex(h => h.task_id === currentRun.task_id);
      if (idx > 0) {
        setPrevRun(history[idx - 1]);
      } else if (history.length > 0) {
        // If not in history yet (e.g. current is running or just finished), take last history item
        const last = history[history.length - 1];
        if (last.task_id !== currentRun.task_id) {
          setPrevRun(last);
        } else if (history.length > 1) {
          setPrevRun(history[history.length - 2]);
        }
      }
    }
  }, [project, currentRun, isOpen]);

  if (!isOpen || !currentRun) return null;

  const getMetricRow = (label, currentVal, prevVal, suffix = "", invert = false) => {
    let diff = null;
    let diffClass = "text-gray-500";
    let diffText = "No change";

    if (currentVal != null && prevVal != null) {
      diff = currentVal - prevVal;
      const positive = invert ? diff < 0 : diff > 0;
      
      if (diff > 0) {
        diffClass = positive ? "text-emerald-400 font-bold" : "text-red-400 font-bold";
        diffText = `+${diff.toFixed(1)}${suffix}`;
      } else if (diff < 0) {
        diffClass = positive ? "text-emerald-400 font-bold" : "text-red-400 font-bold";
        diffText = `${diff.toFixed(1)}${suffix}`;
      }
    }

    return (
      <tr className="border-b border-navy-800/40 text-xs">
        <td className="py-3 font-semibold text-gray-400">{label}</td>
        <td className="py-3 font-bold text-gray-200 text-center">{prevVal !== null && prevVal !== undefined ? `${prevVal}${suffix}` : "—"}</td>
        <td className="py-3 font-bold text-white text-center">{currentVal !== null && currentVal !== undefined ? `${currentVal}${suffix}` : "—"}</td>
        <td className={`py-3 text-center ${diffClass}`}>{diffText}</td>
      </tr>
    );
  };

  const getRiskColor = (level) => {
    switch (level) {
      case "Critical": return "text-red-400 bg-red-500/10 border-red-500/20";
      case "High": return "text-orange-400 bg-orange-500/10 border-orange-500/20";
      case "Medium": return "text-amber-400 bg-amber-500/10 border-amber-500/20";
      case "Low": return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
      default: return "text-gray-400 bg-gray-500/10 border-gray-500/20";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div 
        className="w-full max-w-lg bg-navy-900 border border-navy-700/60 rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: "scaleUp 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
      >
        {/* Header */}
        <div className="p-5 border-b border-navy-700/50 flex items-center justify-between bg-navy-850">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-1.5">
              ⚖️ Run Comparison Delta
            </h3>
            <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Comparing current audit against prior baseline results</p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors h-7 w-7 rounded-lg border border-navy-700 flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {!prevRun ? (
            <div className="py-12 text-center text-gray-500 text-xs italic space-y-2">
              <span>📂</span>
              <p>No historical runs found for this project engagement.</p>
              <p className="text-[10px]">Comparative analytics require at least two completed dashboard runs.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-navy-700 text-[10px] uppercase text-gray-500 tracking-wider">
                    <th className="pb-2">Metric Dimension</th>
                    <th className="pb-2 text-center">Previous Run</th>
                    <th className="pb-2 text-center">Current Run</th>
                    <th className="pb-2 text-center">Delta</th>
                  </tr>
                </thead>
                <tbody>
                  {getMetricRow("Health Score", currentRun.health_score, prevRun.health_score)}
                  
                  {/* Risk Level comparison */}
                  <tr className="border-b border-navy-800/40 text-xs">
                    <td className="py-3 font-semibold text-gray-400">Risk Level</td>
                    <td className="py-3 text-center">
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${getRiskColor(prevRun.risk_level)}`}>
                        {prevRun.risk_level || "Unknown"}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${getRiskColor(currentRun.risk_level)}`}>
                        {currentRun.risk_level || "Unknown"}
                      </span>
                    </td>
                    <td className="py-3 text-center text-gray-500 font-semibold">
                      {prevRun.risk_level === currentRun.risk_level ? "No change" : "Shifted"}
                    </td>
                  </tr>

                  {getMetricRow("Goal Clarity", currentRun.metrics?.goal_clarity, prevRun.metrics?.goal_clarity, "%")}
                  {getMetricRow("Risk Exposure", 
                    currentRun.metrics?.goal_clarity ? (currentRun.metrics?.risks_list?.length * 15 + 10) : 30, 
                    prevRun.metrics?.goal_clarity ? (prevRun.metrics?.risks_list?.length * 15 + 10) : 30, 
                    "%", true)}
                  {getMetricRow("Roadmap Feasibility", currentRun.metrics?.goal_feasibility, prevRun.metrics?.goal_feasibility, "%")}
                  {getMetricRow("KPI Completeness", currentRun.metrics?.kpi_completeness, prevRun.metrics?.kpi_completeness, "%")}
                  {getMetricRow("Stakeholder Alignment", 
                    currentRun.metrics?.stakeholder_sentiment ? Math.round(currentRun.metrics.stakeholder_sentiment * 100) : null, 
                    prevRun.metrics?.stakeholder_sentiment ? Math.round(prevRun.metrics.stakeholder_sentiment * 100) : null, 
                    "%")}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-navy-950/60 border-t border-navy-800/60 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-navy-800 border border-navy-700 hover:border-navy-600 rounded-lg text-xs font-bold text-gray-300 transition-colors cursor-pointer"
          >
            Close Comparison
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes scaleUp {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
