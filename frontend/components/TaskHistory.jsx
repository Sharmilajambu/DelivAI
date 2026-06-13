import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { fetchJson } from "../lib/api";

const STATUS_DOT = {
  running: "bg-yellow-400 animate-pulse",
  completed: "bg-emerald-500",
  approved: "bg-emerald-400",
  rejected: "bg-red-400",
  failed: "bg-red-500",
};

export default function TaskHistory({ activeTaskId, onSelectTask }) {
  const router = useRouter();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const load = () => fetchJson("/tasks").then(setTasks).catch(() => {});
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [activeTaskId]);

  if (!tasks.length) return null;

  return (
    <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-4 backdrop-blur-sm shadow-sm">
      <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">
        Run History
      </h3>
      <ul className="space-y-2 max-h-64 overflow-y-auto">
        {tasks.map((t) => (
          <li key={t.task_id}>
            <button
              onClick={() => onSelectTask ? onSelectTask(t.task_id) : router.push(`/runs/${t.task_id}`)}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm transition-colors ${
                t.task_id === activeTaskId
                  ? "bg-emerald-600/20 border border-emerald-600/40"
                  : "hover:bg-navy-700 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${STATUS_DOT[t.status] || "bg-gray-500"}`} />
                <span className="text-gray-300 truncate flex-1">{t.goal}</span>
              </div>
              <div className="flex gap-2 mt-1 text-xs text-gray-500">
                <span>{t.project}</span>
                {t.health_score != null && <span>• {t.health_score}/100</span>}
                {t.risk_level && <span>• {t.risk_level}</span>}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
