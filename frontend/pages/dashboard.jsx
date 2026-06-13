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
import ReactMarkdown from "react-markdown";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [project, setProject] = useState("BFSI");
  const [showConfigEditor, setShowConfigEditor] = useState(false);
  const [sessionStats, setSessionStats] = useState({ runs: 0 });
  const [suggestedGoal, setSuggestedGoal] = useState("");
  const goalInputRef = useRef(null);

  // DelivAI upgrade states
  const [delivaiReport, setDelivaiReport] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const handleDownloadPDF = async () => {
    if (!delivaiReport) return;
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      const res = await fetch(`${API_BASE}/api/export-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(delivaiReport),
      });

      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      
      const safe_project_name = delivaiReport.project_name.replace(/\s+/g, "_");
      const current_date = new Date().toISOString().slice(0, 10);
      a.download = `DelivAI_Report_${safe_project_name}_${current_date}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Failed to download PDF: " + err.message);
    }
  };

  const handleApproveAndSend = () => {
    triggerToast("Report approved and marked for delivery.");
  };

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
          const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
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

        <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 space-y-5">
            <div ref={goalInputRef}>
              <GoalInput
                onTaskStarted={handleTaskStarted}
                onReportGenerated={(report) => {
                  setDelivaiReport(report);
                  setTimeout(() => {
                    const el = document.getElementById("delivai-report-output");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }, 100);
                }}
                project={project}
                setProject={setProject}
                suggestedGoal={suggestedGoal}
                onSuggestedGoalConsumed={() => setSuggestedGoal("")}
              />
            </div>

            {/* DelivAI Generated Report Section */}
            {delivaiReport ? (
              <div id="delivai-report-output" className="fade-in bg-navy-850 rounded-xl border border-navy-700/50 p-6 space-y-6 shadow-xl relative mt-6">
                
                {/* Header Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-navy-700/60 pb-4">
                  <div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <span>📊</span> DelivAI Delivery Assessment
                    </h2>
                    <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{delivaiReport.project_name} Audit Report</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleDownloadPDF}
                      className="px-4 py-2 border border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/10 rounded-lg text-xs font-bold cursor-pointer transition-all"
                    >
                      ↓ Download as PDF
                    </button>
                    
                    <button
                      onClick={handleApproveAndSend}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs cursor-pointer shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all"
                    >
                      ✓ Approve & Send
                    </button>
                    
                    <button
                      onClick={() => setDelivaiReport(null)}
                      className="px-3 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-all cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Score & Risk Level Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-navy-900/60 border border-navy-700/40 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Delivery Health Score</p>
                      <p className="text-2xl font-black text-white font-mono">{delivaiReport.health_score}/100</p>
                    </div>
                    <div className="text-3xl">🎯</div>
                  </div>
                  
                  <div className="bg-navy-900/60 border border-navy-700/40 p-4 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Delivery Risk Level</p>
                      <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full border ${
                        delivaiReport.risk_level === 'CRITICAL' ? 'bg-red-950/40 text-red-400 border-red-500/30' :
                        delivaiReport.risk_level === 'HIGH' ? 'bg-orange-950/40 text-orange-400 border-orange-500/30' :
                        delivaiReport.risk_level === 'MEDIUM' ? 'bg-amber-950/40 text-amber-400 border-amber-500/30' :
                        'bg-emerald-950/40 text-emerald-400 border-emerald-500/30'
                      }`}>
                        {delivaiReport.risk_level} RISK
                      </span>
                    </div>
                    <div className="text-3xl">⚠️</div>
                  </div>
                </div>

                {/* Summary Panels */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-navy-900/40 border border-navy-800/60 p-4 rounded-xl space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Sprint Tasks (Jira)</h4>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">{delivaiReport.sprint_summary}</p>
                  </div>
                  
                  <div className="bg-navy-900/40 border border-navy-800/60 p-4 rounded-xl space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Incidents (ServiceNow)</h4>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">{delivaiReport.incident_summary}</p>
                  </div>
                  
                  <div className="bg-navy-900/40 border border-navy-800/60 p-4 rounded-xl space-y-2">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Client Communications</h4>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">{delivaiReport.email_highlights}</p>
                  </div>
                </div>

                {/* Full synthesized markdown report */}
                <div className="bg-navy-900/50 border border-navy-700/40 p-6 rounded-xl space-y-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-navy-800 pb-2">Full Synthesized Report</h4>
                  <div className="prose prose-invert prose-xs max-w-none text-gray-300 max-h-96 overflow-y-auto pr-2">
                    <ReactMarkdown>{delivaiReport.full_report}</ReactMarkdown>
                  </div>
                </div>
              </div>
            ) : (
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
            )}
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
      
      {/* Toast Notification */}
      {toastMessage && (
        <div 
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-emerald-950 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl shadow-lg shadow-emerald-500/10 font-sans"
          style={{ 
            boxShadow: "0 10px 30px rgba(16, 185, 129, 0.15)",
            animation: "fadein 0.3s ease" 
          }}
        >
          <span className="text-lg">✓</span>
          <div>
            <p className="text-xs font-bold">{toastMessage}</p>
          </div>
        </div>
      )}
    </Layout>
  );
}
