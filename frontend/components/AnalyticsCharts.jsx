import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend
} from "recharts";

const tooltipStyle = {
  backgroundColor: "#0b1329",
  border: "1px solid #1e293b",
  borderRadius: "8px",
  fontSize: "11px",
  color: "#9ca3af"
};

export default function AnalyticsCharts({ metrics }) {
  if (!metrics) return null;

  // 1. Goal Progress Projection
  const phases = metrics.phases || [];
  const totalMonths = phases.length > 0 ? Math.max(...phases.map(p => p.end_month || 6)) : 6;
  
  const projectionData = [];
  for (let m = 0; m <= totalMonths; m++) {
    // Project progress linearly or stepped based on months
    const projectedProgress = Math.round((m / totalMonths) * 100);
    projectionData.push({
      month: `Month ${m}`,
      Projected: projectedProgress,
      Baseline: 0
    });
  }

  // 2. Risk Grid Mapping (2x2 Heatmap)
  const risksList = metrics.risks_list || [];
  
  // Categorize risks into 2x2 bins
  const riskBins = {
    "High-High": [], // High Likelihood, High Impact (Critical Red)
    "High-Low": [],  // High Likelihood, Low/Medium Impact (High Amber)
    "Low-High": [],  // Low Likelihood, High Impact (Medium Orange)
    "Low-Low": []    // Low Likelihood, Low Impact (Low Green)
  };

  risksList.forEach((r, idx) => {
    const isHighLikelihood = r.likelihood === "High" || r.likelihood === "Medium";
    const isHighImpact = r.impact === "High" || r.impact === "Medium";
    const label = `R${idx + 1}`;
    
    if (isHighLikelihood && isHighImpact) {
      riskBins["High-High"].push({ ...r, label });
    } else if (isHighLikelihood && !isHighImpact) {
      riskBins["High-Low"].push({ ...r, label });
    } else if (!isHighLikelihood && isHighImpact) {
      riskBins["Low-High"].push({ ...r, label });
    } else {
      riskBins["Low-Low"].push({ ...r, label });
    }
  });

  // 3. KPI Comparison Data
  const kpisList = metrics.kpis_list || [];
  const kpiChartData = kpisList.map((k, idx) => ({
    name: k.name.length > 15 ? k.name.slice(0, 15) + "…" : k.name,
    Baseline: 0,
    Projected: 75,
    Target: 100,
    fullName: k.name,
    desc: k.description
  }));

  return (
    <div className="space-y-8 w-full font-sans select-none">
      
      {/* Top Row: Goal Progress and KPI Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Goal Progress Projection Chart */}
        <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-1">📈 Goal Progress Projection</h3>
            <p className="text-[10px] text-gray-500 font-semibold mb-4">Chronological velocity model targeting 100% outcome delivery</p>
          </div>
          
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData}>
                <defs>
                  <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Area type="monotone" dataKey="Projected" stroke="#3b82f6" fill="url(#projGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          
          <p className="text-[10px] text-gray-400 mt-4 leading-normal bg-navy-950/40 p-2.5 rounded-lg border border-navy-800 italic">
            <strong>What This Means:</strong> Shows the simulated milestone velocity path over time, targeting 100% success outcomes at Month {totalMonths}.
          </p>
        </div>

        {/* KPI Progress Tracker */}
        <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-1">📊 KPI Progress Targets</h3>
            <p className="text-[10px] text-gray-500 font-semibold mb-4">Comparison of target KPI indexes against baseline parameters</p>
          </div>

          <div className="h-44 w-full">
            {kpiChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kpiChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 9 }} />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="Projected" fill="#fbbf24" radius={[3, 3, 0, 0]} name="Projected" />
                  <Bar dataKey="Target" fill="#10b981" radius={[3, 3, 0, 0]} name="Target" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500 italic">
                Decomposing goal KPIs...
              </div>
            )}
          </div>

          <p className="text-[10px] text-gray-400 mt-4 leading-normal bg-navy-950/40 p-2.5 rounded-lg border border-navy-800 italic">
            <strong>What This Means:</strong> Visualizes the target gap closure. Baseline state starts at 0% change, with green bars representing final success targets.
          </p>
        </div>

      </div>

      {/* Bottom Row: Risk Heatmap and Timeline milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* 2x2 Risk Heatmap Matrix */}
        <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-1">⚡ Risk Heatmap Matrix (2x2)</h3>
            <p className="text-[10px] text-gray-500 font-semibold mb-4">Plotted distribution of likelihood vs impact scores</p>
          </div>

          <div className="grid grid-cols-2 grid-rows-2 h-44 border border-navy-700 rounded-lg overflow-hidden relative font-mono text-[10px] font-bold">
            {/* Top-Left: High L, Low I (Amber/Yellow) */}
            <div className="bg-amber-950/15 border-r border-b border-navy-700 p-2 flex flex-col justify-between">
              <span className="text-[9px] text-amber-500 uppercase">High Likelihood / Low Impact</span>
              <div className="flex flex-wrap gap-1">
                {riskBins["High-Low"].map(r => (
                  <span key={r.label} title={r.description} className="h-5 w-5 rounded-full bg-amber-500 text-navy-950 flex items-center justify-center cursor-help shadow-lg">
                    {r.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Top-Right: High L, High I (Critical Red) */}
            <div className="bg-red-950/25 border-b border-navy-700 p-2 flex flex-col justify-between">
              <span className="text-[9px] text-red-500 uppercase">High Likelihood / High Impact</span>
              <div className="flex flex-wrap gap-1">
                {riskBins["High-High"].map(r => (
                  <span key={r.label} title={r.description} className="h-5 w-5 rounded-full bg-red-500 text-white flex items-center justify-center cursor-help shadow-lg animate-pulse">
                    {r.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom-Left: Low L, Low I (Low Green) */}
            <div className="bg-emerald-950/15 border-r border-navy-700 p-2 flex flex-col justify-between">
              <span className="text-[9px] text-emerald-500 uppercase">Low Likelihood / Low Impact</span>
              <div className="flex flex-wrap gap-1">
                {riskBins["Low-Low"].map(r => (
                  <span key={r.label} title={r.description} className="h-5 w-5 rounded-full bg-emerald-500 text-navy-950 flex items-center justify-center cursor-help shadow-lg">
                    {r.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom-Right: Low L, High I (High Orange) */}
            <div className="bg-orange-950/20 p-2 flex flex-col justify-between">
              <span className="text-[9px] text-orange-500 uppercase">Low Likelihood / High Impact</span>
              <div className="flex flex-wrap gap-1">
                {riskBins["Low-High"].map(r => (
                  <span key={r.label} title={r.description} className="h-5 w-5 rounded-full bg-orange-400 text-navy-950 flex items-center justify-center cursor-help shadow-lg">
                    {r.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {risksList.length > 0 ? (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-gray-400 border-t border-navy-800/50 pt-2 font-mono">
                {risksList.map((r, i) => (
                  <span key={i} className="hover:text-white transition-colors cursor-help" title={r.mitigation}>
                    <strong className={
                      r.likelihood === "High" && r.impact === "High" ? "text-red-400" :
                      r.likelihood === "High" || r.impact === "High" ? "text-amber-400" : "text-emerald-400"
                    }>R{i + 1}:</strong> {r.description.slice(0, 30)}…
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[9px] text-gray-500 italic">No risks identified.</p>
            )}
            <p className="text-[10px] text-gray-400 leading-normal bg-navy-950/40 p-2.5 rounded-lg border border-navy-800 italic">
              <strong>What This Means:</strong> Highlights critical failure paths. Immediately mitigation priority must focus on elements in the top-right box (Red).
            </p>
          </div>
        </div>

        {/* Timeline View (Stepped milestones with completion %) */}
        <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-1">📅 Phase Timeline milestones</h3>
            <p className="text-[10px] text-gray-500 font-semibold mb-4">Gantt-style task progression & ownership details</p>
          </div>

          <div className="h-44 overflow-y-auto space-y-2.5 pr-1.5 scrollbar-thin">
            {phases.length > 0 ? (
              phases.map((p, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-navy-900/40 border border-navy-800/60 text-xs">
                  <div className="flex items-center justify-between font-bold mb-1">
                    <span className="text-gray-200">{p.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-navy-700 text-gray-400 font-semibold font-mono">{p.duration}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-gray-500 font-medium">
                    <span>Owner: {p.owner}</span>
                    <span>•</span>
                    <span className="truncate max-w-[200px]">Criteria: {p.success_criteria}</span>
                  </div>
                  
                  {/* Phase completion percentage mock visual bar */}
                  <div className="h-1 rounded-full bg-navy-950 overflow-hidden mt-2">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${p.completion_pct || (idx === 0 ? 30 : 0)}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500 italic">
                Decomposing roadmap milestones...
              </div>
            )}
          </div>

          <p className="text-[10px] text-gray-400 mt-4 leading-normal bg-navy-950/40 p-2.5 rounded-lg border border-navy-800 italic">
            <strong>What This Means:</strong> Breaks your goal timeline into scheduled phases, mapping critical requirements, dependencies, and owners per step.
          </p>
        </div>

      </div>

    </div>
  );
}
