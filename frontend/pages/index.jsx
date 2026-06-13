import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/router";
import Layout from "../components/Layout";
import GoalInput from "../components/GoalInput";
import TaskHistory from "../components/TaskHistory";
import ConfigEditor from "../components/ConfigEditor";
import PortfolioView from "../components/PortfolioView";
import ClientView from "../components/ClientView";
import ActionTracker from "../components/ActionTracker";
import AlertCenter from "../components/AlertCenter";
import HealthTrendChart from "../components/HealthTrendChart";
import { fetchJson } from "../lib/api"; // fallback helper or fetch json API

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [project, setProject] = useState("BFSI");
  const [showConfigEditor, setShowConfigEditor] = useState(false);
  const [sessionStats, setSessionStats] = useState({ runs: 0 });
  const [suggestedGoal, setSuggestedGoal] = useState("");
  const goalInputRef = useRef(null);

  // Portfolio details state
  const [selectedProject, setSelectedProject] = useState(null);

  // Client view states
  const [latestApprovedTask, setLatestApprovedTask] = useState(null);
  const [loadingClientTask, setLoadingClientTask] = useState(false);

  // Fetch logged in user on load
  useEffect(() => {
    const cached = localStorage.getItem("delivai_user");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setUser(parsed);
        
        // Auto-assign project from list if active project is not assigned
        const assigned = parsed.assignedProjects || [];
        if (assigned.length > 0 && !assigned.includes(project)) {
          setProject(assigned[0]);
        }
      } catch (e) {}
    }
  }, []);

  // Sync client approved report details
  useEffect(() => {
    const fetchClientReport = async () => {
      if (user?.role === "client" && project) {
        setLoadingClientTask(true);
        try {
          const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
          const tasks = await fetchJson(`${API_URL}/tasks`);
          const approved = tasks.find((t) => t.project === project && t.status === "approved");
          
          if (approved) {
            const details = await fetchJson(`${API_URL}/status/${approved.task_id}`);
            setLatestApprovedTask(details);
          } else {
            setLatestApprovedTask(null);
          }
        } catch (e) {
          console.error("Failed to load client report:", e);
          setLatestApprovedTask(null);
        } finally {
          setLoadingClientTask(false);
        }
      }
    };

    if (user) {
      fetchClientReport();
    }
  }, [user, project]);

  const handleTaskStarted = useCallback((id) => {
    setSessionStats((p) => ({ runs: p.runs + 1 }));
    router.push(`/runs/${id}`);
  }, [router]);

  const suggestions = [
    "Prepare Q3 status report for the BFSI engagement",
    "Weekly delivery health check for Healthcare project",
    "Black Friday readiness assessment for Retail engagement",
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4 text-gray-400 font-sans">
        <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">Loading Dashboard...</p>
      </div>
    );
  }

  // 1. CLIENT ROUTE
  if (user.role === "client") {
    const assigned = user.assignedProjects || ["BFSI"];
    return (
      <Layout sessionStats={sessionStats}>
        <div className="space-y-6">
          <div className="flex justify-end gap-3 bg-navy-850 p-3 rounded-xl border border-navy-700/50">
            <span className="text-xs text-gray-400 font-bold self-center">Active Engagement:</span>
            <select
              value={project}
              onChange={(e) => setProject(e.target.value)}
              className="bg-navy-900 border border-navy-700 rounded-lg px-3 py-1.5 text-xs text-gray-200 outline-none focus:border-emerald-500"
            >
              {assigned.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          {loadingClientTask ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
              <p className="text-sm text-gray-400">Loading approved report...</p>
            </div>
          ) : (
            <ClientView project={project} taskData={latestApprovedTask} />
          )}
        </div>
      </Layout>
    );
  }

  // 2. SUPER ADMIN & DELIVERY MANAGER PORTFOLIO ROUTE
  const isPortfolioRole = user.role === "super_admin" || user.role === "delivery_manager";
  if (isPortfolioRole && !selectedProject) {
    return (
      <Layout sessionStats={sessionStats}>
        <PortfolioView user={user} onSelectProject={(proj) => {
          setProject(proj);
          setSelectedProject(proj);
        }} />
      </Layout>
    );
  }

  // Standard Single Project Dashboard layout for PMs, Tech Leads, and Selected Portfolio Views
  const isTechLead = user.role === "tech_lead";

  return (
    <Layout sessionStats={sessionStats}>
      <div className="space-y-6">
        {/* Back to Portfolio control for Managers */}
        {isPortfolioRole && selectedProject && (
          <div className="mb-4">
            <button
              onClick={() => setSelectedProject(null)}
              className="px-4 py-2 text-xs font-bold rounded-lg border border-navy-700 bg-navy-850 text-gray-300 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer"
            >
              ← Return to Portfolio Grid
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 space-y-5">
            <div ref={goalInputRef}>
              <GoalInput
                onTaskStarted={handleTaskStarted}
                project={project}
                setProject={setProject}
                suggestedGoal={suggestedGoal}
                onSuggestedGoalConsumed={() => setSuggestedGoal("")}
              />
            </div>

            {/* Empty Dashboard State (Enhancements summary widgets) */}
            <div className="space-y-6">
              <div className="fade-in flex flex-col items-center py-8 gap-4 text-center border border-dashed border-navy-700/50 rounded-xl bg-navy-950/20">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl bg-emerald-500/5 border border-emerald-500/10">🎯</div>
                <div>
                  <p className="text-sm font-semibold text-gray-300">Start an audit session to analyze delivery checkpoints</p>
                  <p className="text-xs text-gray-500 mt-1">Select from the suggestions below to prepulate the goal prompt</p>
                </div>
                <div className="flex flex-col gap-2 w-full max-w-md px-6">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => setSuggestedGoal(s)}
                      className="text-left text-xs px-4 py-2.5 rounded-lg border border-navy-600 text-gray-400 hover:border-emerald-600/50 hover:text-emerald-400 bg-navy-900/30 transition-all"
                    >
                      ▸ {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Health Trends and Action items shown even without running a task */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <HealthTrendChart project={project} />
                <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-4 backdrop-blur-sm shadow-sm space-y-4">
                  <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">📋 Active Mitigations</h3>
                  <p className="text-[11px] text-gray-400 leading-relaxed">Ensure actions are resolved before sprint reviews.</p>
                  <div className="border-t border-navy-800 pt-3">
                    <ActionTracker project={project} />
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <aside className="space-y-5">
            <TaskHistory onSelectTask={(id) => router.push(`/runs/${id}`)} />
            <AlertCenter project={project} />
            <button
              onClick={() => setShowConfigEditor(true)}
              className="w-full text-xs px-4 py-2.5 rounded-lg border border-navy-600 text-gray-300 hover:text-emerald-400 font-medium bg-navy-900/40 transition-colors cursor-pointer"
            >
              ⚙️ Simulate Scenario
            </button>
          </aside>
        </div>
      </div>
      {showConfigEditor && <ConfigEditor activeProject={project} onClose={() => setShowConfigEditor(false)} />}
    </Layout>
  );
}
