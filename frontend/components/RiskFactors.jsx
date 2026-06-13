const SEVERITY_STYLE = {
  critical: "bg-red-600/20 text-red-400 border-red-600/40",
  high: "bg-orange-600/20 text-orange-400 border-orange-600/40",
  medium: "bg-amber-600/20 text-amber-400 border-amber-600/40",
  low: "bg-emerald-600/20 text-emerald-400 border-emerald-600/40",
};

export default function RiskFactors({ riskDetails }) {
  if (!riskDetails) return null;

  const factors = riskDetails.risk_factors || [];

  return (
    <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5 w-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-300">AI Risk Analysis</h3>
        {riskDetails.confidence != null && (
          <span className="text-xs text-gray-500">
            Confidence: {Math.round(riskDetails.confidence * 100)}%
          </span>
        )}
      </div>
      <p className="text-sm text-gray-400 mb-3">{riskDetails.reason}</p>
      <div className="flex flex-wrap gap-2">
        {factors.map((f, i) => (
          <span
            key={i}
            className={`text-xs px-3 py-1 rounded-full border ${
              SEVERITY_STYLE[f.severity?.toLowerCase()] || SEVERITY_STYLE.medium
            }`}
          >
            {f.name} ({f.severity})
          </span>
        ))}
      </div>
      <p className="text-sm text-emerald-400/80 mt-3">
        → {riskDetails.recommended_action}
      </p>
    </div>
  );
}
