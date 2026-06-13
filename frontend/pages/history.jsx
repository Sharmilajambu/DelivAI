import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Layout from "../components/Layout";
import { fetchJson } from "../lib/api";

export default function HistoryPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const load = () => fetchJson("/tasks?limit=50").then(setTasks).catch(() => {});
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Layout>
      <div className="space-y-6 fade-in">
        <div>
          <h2 className="text-2xl font-bold text-white">Run History</h2>
          <p className="text-sm text-gray-500 mt-1">Click any run to open its detail page</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map((t) => (
            <button key={t.task_id} onClick={() => router.push(`/runs/${t.task_id}`)}
              className="text-left rounded-xl border border-navy-600 bg-navy-800/40 p-5 hover:border-emerald-500/30 transition-all group">
              <p className="text-sm font-medium text-gray-200 group-hover:text-white">{t.goal}</p>
              <div className="flex gap-3 mt-2 text-[11px] text-gray-500">
                <span>{t.project}</span>
                {t.health_score != null && <span className="text-emerald-500">{t.health_score}/100</span>}
                <span>{t.status}</span>
              </div>
            </button>
          ))}
        </div>
        {!tasks.length && (
          <p className="text-center text-gray-500">No runs yet. <Link href="/" className="text-emerald-400">Start a pipeline</Link></p>
        )}
      </div>
    </Layout>
  );
}
