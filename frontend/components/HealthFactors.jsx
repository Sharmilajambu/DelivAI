export default function HealthFactors({ factors = [] }) {
  if (!factors.length) return null;

  return (
    <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5 w-full">
      <h3 className="text-sm font-semibold text-gray-300 mb-3">Health Score Breakdown</h3>
      <ul className="space-y-2">
        {factors.map((f, i) => (
          <li key={i} className="flex items-center justify-between text-sm">
            <div>
              <span className="text-gray-300">{f.factor}</span>
              {f.detail && <span className="text-gray-500 text-xs ml-2">— {f.detail}</span>}
            </div>
            <span className={`font-mono font-semibold ${f.impact >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {f.impact >= 0 ? "+" : ""}{f.impact}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
