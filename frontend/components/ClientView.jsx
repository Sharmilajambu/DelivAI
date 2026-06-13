import ReactMarkdown from "react-markdown";

export default function ClientView({ project, taskData }) {
  if (!taskData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-sm text-gray-400">Loading delivery dashboard...</p>
      </div>
    );
  }

  // Ensure client only sees approved report content
  const isApproved = taskData.status === "approved";
  const reportContent = isApproved ? taskData.report : null;

  const getStatusDetails = (score) => {
    if (score === null || score === undefined) return { label: "No Audits Yet", bg: "bg-gray-600/10 text-gray-400 border-gray-600/25", desc: "No automated delivery assessment has been approved for this project yet." };
    if (score >= 70) return { label: "On Track", bg: "bg-emerald-600/10 text-emerald-400 border-emerald-500/20", desc: "Project health is high. Delivery milestones and SLA compliance are within target parameters." };
    if (score >= 40) return { label: "Needs Attention", bg: "bg-amber-600/10 text-amber-400 border-amber-500/20", desc: "Some risks detected in sprint progress or communication channels. Mitigation plans are underway." };
    return { label: "Critical Risk", bg: "bg-red-600/10 text-red-400 border-red-500/20", desc: "Critical delivery blockers or unresolved incidents require immediate remediation." };
  };

  const status = getStatusDetails(taskData.health_score);
  const slaPct = taskData.metrics?.sla_compliance_pct ?? 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6 fade-in">
      {/* Header Info */}
      <div className="rounded-2xl border border-navy-700/50 bg-navy-850 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 h-40 w-40 bg-radial-gradient from-emerald-500/5 to-transparent pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20">
              Client Portal
            </span>
            <h1 className="text-2xl font-black text-white mt-2 tracking-tight">
              {project} Delivery Dashboard
            </h1>
            <p className="text-xs text-gray-500 font-semibold mt-1">
              Real-time delivery assurance metrics reviewed and validated by your delivery management team.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-center p-3 px-4 rounded-xl bg-navy-900/50 border border-navy-700/50">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Health Index</p>
              <p className="text-xl font-black text-white mt-0.5">
                {taskData.health_score ?? "—"}<span className="text-xs text-gray-500 font-semibold">/100</span>
              </p>
            </div>
            <div className="text-center p-3 px-4 rounded-xl bg-navy-900/50 border border-navy-700/50">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">SLA Met</p>
              <p className="text-xl font-black text-emerald-400 mt-0.5">{slaPct}%</p>
            </div>
          </div>
        </div>

        {/* Status indicator row */}
        <div className={`mt-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ${status.bg}`}>
          <span className="text-sm font-extrabold uppercase shrink-0 px-2 py-0.5 rounded bg-black/10 border border-black/10">
            {status.label}
          </span>
          <p className="text-xs font-semibold leading-relaxed">{status.desc}</p>
        </div>
      </div>

      {/* Report Container */}
      <div className="rounded-2xl border border-navy-700/50 bg-navy-800/20 backdrop-blur-xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-navy-850 border-b border-navy-700/50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-200 uppercase tracking-widest flex items-center gap-2">
            <span>📄</span> Executive Delivery Summary
          </h2>
          <span className="text-[10px] font-bold text-gray-500">
            Updated {taskData.completed_at ? new Date(taskData.completed_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : "Recently"}
          </span>
        </div>
        
        <div className="p-6 md:p-8 text-sm text-gray-300 leading-relaxed max-w-none prose prose-invert">
          {isApproved && reportContent ? (
            <ReactMarkdown>{reportContent}</ReactMarkdown>
          ) : (
            <div className="py-12 text-center text-gray-500 space-y-2">
              <span className="text-3xl">⏳</span>
              <p className="text-sm font-bold text-gray-300">Report Review In Progress</p>
              <p className="text-xs max-w-sm mx-auto">
                An audit was recently completed and is undergoing review by your delivery lead. The approved executive details will appear here shortly.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Disclaimers & Validation Footnote */}
      <div className="p-4 rounded-xl border border-navy-750 bg-navy-950/40 text-center text-xs text-gray-500 font-semibold leading-relaxed">
        🤝 Report generated by DelivAI — reviewed and approved by your delivery team
      </div>
    </div>
  );
}
