import { useEffect, useState } from "react";
import { fetchJson } from "../lib/api";

export default function AnalyticsHeader() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchJson("/analytics").then(setStats).catch(() => {});
    const interval = setInterval(() => {
      fetchJson("/analytics").then(setStats).catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  if (!stats) return null;

  return (
    <div className="flex flex-wrap gap-4 text-xs">
      <span className="px-3 py-1 rounded-full bg-navy-800 border border-navy-600 text-gray-400">
        {stats.total_runs} runs
      </span>
      <span className="px-3 py-1 rounded-full bg-emerald-600/10 border border-emerald-600/30 text-emerald-400">
        {stats.approved} approved
      </span>
      <span className="px-3 py-1 rounded-full bg-navy-800 border border-navy-600 text-gray-400">
        avg health {stats.avg_health_score ?? "—"}
      </span>
    </div>
  );
}
