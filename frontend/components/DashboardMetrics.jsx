import { useState } from "react";

const TOOLTIPS = {
  health_score: "Represents overall probability of successfully achieving the project goal based on all indicators.",
  goal_clarity: "Derived from semantic analysis. High clarity means specific, quantifiable targets and dates are defined.",
  risk_score: "Overall threat rate. Aggregates likelihood and impacts of Process, Technical, and Human obstacles.",
  timeline_feasibility: "Determines if your project phases can be completed within the stated duration.",
  kpi_completeness: "Measures if derived metrics cover all dimensions (quality, operations, delivery) of the goal.",
  stakeholder_sentiment: "Measures average alignment and sentiment of key mapped operational roles."
};

const BENCHMARKS = {
  health_score: "Target: >80 points",
  goal_clarity: "Target: >85% specificity",
  risk_score: "Target: <30% threat rate",
  timeline_feasibility: "Target: >75% feasibility",
  kpi_completeness: "Target: >90% coverage",
  stakeholder_sentiment: "Target: >70% alignment"
};

export default function DashboardMetrics({ metrics, healthScore, riskLevel, onSelectMetric }) {
  const [hoveredKey, setHoveredKey] = useState(null);

  if (!metrics) return null;

  const clarity = metrics.goal_clarity ?? 50;
  const riskScore = metrics.goal_clarity ? (metrics.risks_list?.length > 0 ? (Math.min(100, Math.max(0, 10 + metrics.risks_list.length * 15))) : 30) : 30; // derived or calculated risk score
  const feasibility = metrics.goal_feasibility ?? 50;
  const kpiCompleteness = metrics.kpi_completeness ?? 50;
  const stakeholderSentiment = Math.round((metrics.stakeholder_sentiment ?? 0.5) * 100);

  const grade = metrics.health_grade || "Evaluating...";
  const gradeColor =
    healthScore >= 80
      ? "text-emerald-400"
      : healthScore >= 60
      ? "text-amber-400"
      : "text-red-400";

  const gradeBg =
    healthScore >= 80
      ? "from-emerald-950/30 to-emerald-950/5 border-emerald-700/30"
      : healthScore >= 60
      ? "from-amber-950/30 to-amber-950/5 border-amber-700/30"
      : "from-red-950/30 to-red-950/5 border-red-700/30";

  const cards = [
    {
      key: "goal_clarity",
      label: "Goal Clarity",
      value: `${clarity}%`,
      benchmark: BENCHMARKS.goal_clarity,
      color: "text-blue-400",
      icon: "🧠",
      tooltip: TOOLTIPS.goal_clarity,
      trend: clarity >= 75 ? "↑" : "↓",
      trendColor: clarity >= 75 ? "text-emerald-400" : "text-red-400",
    },
    {
      key: "risk_score",
      label: "Risk Exposure",
      value: `${riskScore}%`,
      benchmark: BENCHMARKS.risk_score,
      color: riskScore < 40 ? "text-emerald-400" : riskScore < 70 ? "text-amber-400" : "text-red-400",
      icon: "⚡",
      tooltip: TOOLTIPS.risk_score,
      trend: riskScore < 40 ? "↓" : "↑",
      trendColor: riskScore < 40 ? "text-emerald-400" : "text-red-400",
    },
    {
      key: "timeline_feasibility",
      label: "Roadmap Feasibility",
      value: `${feasibility}%`,
      benchmark: BENCHMARKS.timeline_feasibility,
      color: "text-emerald-400",
      icon: "📅",
      tooltip: TOOLTIPS.timeline_feasibility,
      trend: feasibility >= 70 ? "↑" : "↓",
      trendColor: feasibility >= 70 ? "text-emerald-400" : "text-red-400",
    },
    {
      key: "kpi_completeness",
      label: "KPI Completeness",
      value: `${kpiCompleteness}%`,
      benchmark: BENCHMARKS.kpi_completeness,
      color: "text-purple-400",
      icon: "📊",
      tooltip: TOOLTIPS.kpi_completeness,
      trend: kpiCompleteness >= 80 ? "↑" : "↓",
      trendColor: kpiCompleteness >= 80 ? "text-emerald-400" : "text-red-400",
    },
    {
      key: "stakeholder_sentiment",
      label: "Stakeholder Sentiment",
      value: `${stakeholderSentiment}%`,
      benchmark: BENCHMARKS.stakeholder_sentiment,
      color: "text-pink-400",
      icon: "💬",
      tooltip: TOOLTIPS.stakeholder_sentiment,
      trend: stakeholderSentiment >= 70 ? "↑" : "↓",
      trendColor: stakeholderSentiment >= 70 ? "text-emerald-400" : "text-red-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 w-full select-none font-sans">
      {/* Calculated Health Score Card */}
      <div
        onClick={() => onSelectMetric && onSelectMetric("health_score")}
        onMouseEnter={() => setHoveredKey("health_score")}
        onMouseLeave={() => setHoveredKey(null)}
        className={`col-span-2 lg:col-span-2 rounded-xl border bg-gradient-to-br ${gradeBg} p-4 backdrop-blur-md shadow-md hover:border-emerald-500/40 transition-all duration-300 cursor-pointer relative group flex flex-col justify-between`}
      >
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">
              🏥 Health & Feasibility
            </span>
            <span className="text-xs text-gray-500 group-hover:text-emerald-400 transition-colors">ⓘ</span>
          </div>
          <p className={`text-4xl font-black mt-1 ${gradeColor} tracking-tight`}>
            {healthScore ?? "—"}<span className="text-xs text-gray-500 font-semibold font-mono">/100</span>
          </p>
        </div>
        
        <div className="mt-2 flex items-center justify-between border-t border-navy-800/50 pt-2">
          <div>
            <p className="text-[11px] text-gray-300 font-bold leading-none">{grade}</p>
            <p className="text-[9px] text-gray-500 mt-1">{BENCHMARKS.health_score}</p>
          </div>
          <span className="text-emerald-400 text-xs font-bold font-mono">↑</span>
        </div>

        {/* Floating Tooltip */}
        {hoveredKey === "health_score" && (
          <div className="absolute z-50 left-2 top-full mt-2 w-60 p-3 bg-navy-950 border border-navy-800 rounded-lg text-[11px] leading-relaxed text-gray-300 shadow-2xl pointer-events-none animate-fadeIn">
            <p className="font-bold text-white mb-0.5">Why does this matter to my goal?</p>
            {TOOLTIPS.health_score}
          </div>
        )}
      </div>

      {/* Specialty Agent Metrics */}
      {cards.map(({ key, label, value, benchmark, color, icon, tooltip, trend, trendColor }) => (
        <div
          key={key}
          onClick={() => onSelectMetric && onSelectMetric(key)}
          onMouseEnter={() => setHoveredKey(key)}
          onMouseLeave={() => setHoveredKey(null)}
          className="rounded-xl border border-navy-700/50 bg-navy-800/30 p-4 backdrop-blur-md hover:border-navy-600 transition-all duration-300 shadow-sm flex flex-col justify-between cursor-pointer relative group"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold flex items-center gap-1">
                <span>{icon}</span> {label}
              </span>
              <span className="text-[10px] text-gray-500 group-hover:text-emerald-400 transition-colors">ⓘ</span>
            </div>
            <p className={`text-2xl font-extrabold ${color} tracking-tight mt-2.5`}>
              {value}
            </p>
          </div>

          <div className="mt-2 border-t border-navy-800/40 pt-2 flex items-center justify-between">
            <p className="text-[9px] text-gray-500">{benchmark}</p>
            <span className={`text-[11px] font-bold ${trendColor}`}>{trend}</span>
          </div>

          {/* Floating Tooltip */}
          {hoveredKey === key && (
            <div className="absolute z-50 left-2 top-full mt-2 w-60 p-3 bg-navy-950 border border-navy-800 rounded-lg text-[11px] leading-relaxed text-gray-300 shadow-2xl pointer-events-none animate-fadeIn">
              <p className="font-bold text-white mb-0.5">Why does this matter to my goal?</p>
              {tooltip}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
