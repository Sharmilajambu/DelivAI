import { useEffect, useState } from "react";
import Link from "next/link";
import Layout from "../components/Layout";
import { fetchJson } from "../lib/api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const RISK_COLORS = { Low: "#10b981", Medium: "#f59e0b", High: "#f97316", Critical: "#ef4444" };

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const load = () => {
      fetchJson("/analytics").then(setAnalytics).catch(() => {});
      fetchJson("/tasks?limit=50").then(setTasks).catch(() => {});
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  const riskData = analytics ? Object.entries(analytics.risk_distribution || {}).map(([name, value]) => ({ name, value })) : [];

  return (
    <Layout>
      <div className="space-y-6 fade-in">
        <div>
          <h2 className="text-2xl font-bold text-white">Global Analytics</h2>
          <p className="text-sm text-gray-500 mt-1">Cross-run delivery intelligence</p>
        </div>
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Total Runs", value: analytics.total_runs, color: "var(--accent-blue)" },
              { label: "Completed", value: analytics.completed, color: "var(--accent-green)" },
              { label: "Approved", value: analytics.approved, color: "#34d399" },
              { label: "Rejected", value: analytics.rejected, color: "var(--accent-yellow)" },
              { label: "Failed", value: analytics.failed, color: "var(--accent-red)" },
              { label: "Avg Health", value: analytics.avg_health_score ?? "—", color: "var(--accent-green)" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-navy-600 bg-navy-800/40 p-4 text-center">
                <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Risk Distribution</h3>
            {riskData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {riskData.map((e) => <Cell key={e.name} fill={RISK_COLORS[e.name] || "#64748b"} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#0d1f35", border: "1px solid #1a3050" }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-gray-600 text-center py-10">No risk data yet</p>}
          </div>
          <div className="rounded-xl border border-navy-600 bg-navy-800/40 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Recent Runs</h3>
            <ul className="space-y-2">
              {tasks.slice(0, 5).map((t) => (
                <li key={t.task_id} className="flex justify-between text-xs border-b border-navy-700/50 pb-2">
                  <span className="text-gray-400 truncate flex-1">{t.goal}</span>
                  <Link href={`/runs/${t.task_id}`} className="text-emerald-400 ml-2 shrink-0">View →</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  );
}
