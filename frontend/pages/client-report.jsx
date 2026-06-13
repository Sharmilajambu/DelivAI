import { useRouter } from "next/router";
import Link from "next/link";
import { useTaskStatus } from "../hooks/useTaskStatus";
import ClientView from "../components/ClientView";

export default function ClientReportPage() {
  const router = useRouter();
  const { task } = router.query;
  const taskId = typeof task === "string" ? task : null;
  const { taskData } = useTaskStatus(taskId);

  return (
    <div className="min-h-screen bg-navy-900 text-gray-100 antialiased selection:bg-emerald-500/30 font-sans">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/15 via-navy-950 to-navy-900 pointer-events-none" />
      
      {/* Client Header */}
      <header className="relative border-b border-navy-700/50 bg-navy-800/40 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20 font-black text-navy-900 text-lg">D</div>
            <div>
              <h1 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                Deliv<span className="text-emerald-400">AI</span>
              </h1>
              <p className="text-[9px] text-gray-500 font-semibold uppercase tracking-wider">Secure Delivery Portal</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 px-3 py-1 rounded-full border border-navy-700 bg-navy-800/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Client Access</span>
          </div>
        </div>
      </header>

      {/* Main Client Content */}
      <main className="relative max-w-7xl mx-auto px-6 py-10">
        {taskId ? (
          <ClientView project={taskData?.project || "Project"} taskData={taskData} />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <span className="text-4xl">⚠️</span>
            <h2 className="text-lg font-bold text-white">No Report Specified</h2>
            <p className="text-xs text-gray-500 max-w-sm">
              Please check the URL parameters and ensure a valid DelivAI task ID is provided.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
