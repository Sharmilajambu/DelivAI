import Link from "next/link";
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import AgentDataPanel from "./AgentDataPanel";
import AnalyticsCharts from "./AnalyticsCharts";
import DashboardMetrics from "./DashboardMetrics";
import PipelineStatus from "./PipelineStatus";
import ReportCard from "./ReportCard";
import RiskFactors from "./RiskFactors";
import HealthFactors from "./HealthFactors";
import ActionItems from "./ActionItems";
import ChatAssistant from "./ChatAssistant";
import CompareRuns from "./CompareRuns";
import ScheduleModal from "./ScheduleModal";
import PMGuidancePanel from "./PMGuidancePanel";
import { streamAgentOutput } from "../lib/api";

const TABS = [
  { id: "overview", label: "Overview", icon: "⬡" },
  { id: "analytics", label: "Analytics", icon: "📈" },
  { id: "report", label: "Report", icon: "📊" },
  { id: "actions", label: "Actions", icon: "✅" },
  { id: "chat", label: "RAG Chat", icon: "💬" },
];

export default function RunDashboard({ taskId, taskData, activeTab = "overview" }) {
  const router = useRouter();
  const [role, setRole] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [shared, setShared] = useState(false);
  const [activeMetric, setActiveMetric] = useState("health_score");
  const [streamingMessages, setStreamingMessages] = useState({});

  useEffect(() => {
    const cached = localStorage.getItem("delivai_user");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setRole(parsed.role);
      } catch (e) {}
    }
  }, []);

  // SSE streaming for real-time agent updates
  useEffect(() => {
    if (taskId && taskData?.status === 'running') {
      streamAgentOutput(
        taskId,
        (message) => {
          // Handle streaming messages
          if (message.type === 'agent_stream') {
            setStreamingMessages(prev => ({
              ...prev,
              [message.agent]: message.event.message || prev[message.agent]
            }));
          } else if (message.type === 'progress') {
            // Update task data with progress
            // This would typically trigger a re-fetch or update local state
          }
        },
        (error) => {
          console.error('SSE streaming error:', error);
        },
        (completeData) => {
          // Handle completion
          setStreamingMessages({});
        }
      );
    }
  }, [taskId, taskData?.status]);

  const isTechLead = role === "tech_lead";
  const showReport = taskData && ["completed", "approved", "rejected"].includes(taskData.status);
  const setTab = (tab) => router.push(`/runs/${taskId}?tab=${tab}`, undefined, { shallow: true });

  if (!taskData) {
    return (
      <div className="fade-in flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-emerald-500/30 border-t-emerald-500 animate-spin" />
        <p className="text-sm text-gray-400">Loading pipeline run...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 fade-in font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-navy-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-gray-600 mb-1">
            <Link href="/" className="hover:text-emerald-400">Dashboard</Link><span>/</span>
            <Link href="/history" className="hover:text-emerald-400">Runs</Link><span>/</span>
            <span className="text-gray-400 font-mono">{taskId.slice(0, 8)}…</span>
          </div>
          <h2 className="text-lg font-bold text-white">{taskData.goal}</h2>
          
          <div className="flex flex-wrap items-center gap-2.5 mt-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-navy-700 text-gray-400 border border-navy-600">{taskData.project}</span>
            {taskData.risk_level && <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-950/50 text-orange-400 border border-orange-900/50">{taskData.risk_level} Risk</span>}
            {taskData.health_score != null && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 font-bold font-mono">Health {taskData.health_score}/100</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCompareOpen(true)}
            className="text-xs px-3.5 py-2 rounded-lg border border-navy-700 bg-navy-800/40 hover:bg-navy-750 text-gray-300 hover:text-emerald-400 transition-all font-semibold cursor-pointer"
          >
            ⚖️ Compare Runs
          </button>
          <button
            onClick={() => {
              const url = `${window.location.origin}/client-report?task=${taskId}`;
              navigator.clipboard.writeText(url);
              setShared(true);
              setTimeout(() => setShared(false), 2000);
            }}
            className="text-xs px-3.5 py-2 rounded-lg border border-navy-700 bg-navy-800/40 hover:bg-navy-750 text-gray-300 hover:text-emerald-400 transition-all font-semibold cursor-pointer"
          >
            🔗 {shared ? "Copied URL!" : "Share Report"}
          </button>
          <button
            onClick={() => setScheduleOpen(true)}
            className="text-xs px-3.5 py-2 rounded-lg border border-navy-700 bg-navy-800/40 hover:bg-navy-750 text-gray-300 hover:text-emerald-400 transition-all font-semibold cursor-pointer"
          >
            📅 Schedule Audit
          </button>
        </div>
      </div>

      <div className="tab-bar">
        {TABS.map((t) => (
          <button key={t.id} className={`tab-item ${activeTab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>{t.icon} {t.label}</button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          <div className="xl:col-span-3 space-y-5">
            {isTechLead && showReport && (
              <div className="space-y-4 p-5 rounded-2xl border border-navy-700/50 bg-navy-800/10 backdrop-blur-sm">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">⚠️ Technical Focus: Mitigations Roadmap</h3>
                <ActionItems taskId={taskId} taskData={taskData} />
              </div>
            )}

            <DashboardMetrics 
              metrics={taskData.metrics} 
              healthScore={taskData.health_score} 
              riskLevel={taskData.risk_level} 
              onSelectMetric={setActiveMetric} 
            />
            
            {/* AI diagnosis summary block */}
            {showReport && taskData.risk_details && (
              <div className={`p-5 rounded-2xl border bg-navy-850/30 backdrop-blur-md space-y-4 shadow-lg ${
                taskData.risk_level === "Critical" ? "border-red-500/35 shadow-red-950/10" :
                taskData.risk_level === "High" ? "border-orange-500/35 shadow-orange-950/10" :
                taskData.risk_level === "Medium" ? "border-amber-500/35 shadow-amber-950/10" :
                "border-emerald-500/35 shadow-emerald-950/10"
              }`}>
                <div className="flex items-center gap-2 border-b border-navy-800 pb-2.5">
                  <span className="text-lg">🤖</span>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">AI Delivery Diagnosis & Insights</h3>
                    <p className="text-[10px] text-gray-500 font-semibold">Decoded takeaways for goal: &ldquo;{taskData.goal}&rdquo;</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">🔍 What's Happening</p>
                    <p className="text-gray-300 font-semibold">{taskData.risk_details.reason || "Analysis completed successfully. Review domain agent tabs below for granular telemetry."}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">🎯 Recommended Immediate Action</p>
                    <p className="text-emerald-400 font-bold">{taskData.risk_details.recommended_action || "Continue monitoring active sprint metrics."}</p>
                  </div>
                </div>
              </div>
            )}

            <PipelineStatus 
              steps={taskData.steps} 
              taskStatus={taskData.status} 
              durationSeconds={taskData.duration_seconds} 
              agentOutputs={taskData.agent_outputs}
              taskId={taskId}
              streamingMessages={streamingMessages}
            />

            {taskData.metrics && <AnalyticsCharts metrics={taskData.metrics} />}

            <AgentDataPanel agentOutputs={taskData.agent_outputs} events={taskData.events} />
            
            {showReport && (
              <div className="flex gap-3 flex-wrap">
                <button onClick={() => setTab("report")} className="text-xs px-4 py-2 rounded-lg bg-emerald-600/15 text-emerald-400 border border-emerald-500/25 cursor-pointer">View Full Report →</button>
                <button onClick={() => setTab("actions")} className="text-xs px-4 py-2 rounded-lg bg-navy-700/50 text-gray-300 border border-navy-600 cursor-pointer">Mitigation Actions →</button>
                <button onClick={() => setTab("chat")} className="text-xs px-4 py-2 rounded-lg bg-navy-700/50 text-gray-300 border border-navy-600 cursor-pointer">Ask RAG Assistant →</button>
              </div>
            )}
          </div>
          
          <aside className="xl:col-span-1">
            <PMGuidancePanel activeKey={activeMetric} taskData={taskData} onSelectTab={setTab} />
          </aside>
        </div>
      )}
      
      {activeTab === "analytics" && (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          <div className="xl:col-span-3 space-y-5">
            <DashboardMetrics metrics={taskData.metrics} healthScore={taskData.health_score} riskLevel={taskData.risk_level} onSelectMetric={setActiveMetric} />
            {taskData.metrics && <AnalyticsCharts metrics={taskData.metrics} />}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <RiskFactors riskDetails={taskData.risk_details} />
              <HealthFactors factors={taskData.metrics?.health_factors} />
            </div>
          </div>
          <aside className="xl:col-span-1">
            <PMGuidancePanel activeKey={activeMetric} taskData={taskData} onSelectTab={setTab} />
          </aside>
        </div>
      )}
      
      {activeTab === "report" && showReport && (
        <ReportCard taskId={taskId} report={taskData.report} riskLevel={taskData.risk_level} healthScore={taskData.health_score} status={taskData.status} />
      )}
      {activeTab === "actions" && showReport && <ActionItems taskId={taskId} taskData={taskData} fullPage />}
      {activeTab === "chat" && showReport && <ChatAssistant taskId={taskId} goal={taskData.goal} fullPage />}

      <CompareRuns project={taskData.project} currentRun={taskData} isOpen={compareOpen} onClose={() => setCompareOpen(false)} />
      <ScheduleModal project={taskData.project} isOpen={scheduleOpen} onClose={() => setScheduleOpen(false)} />
    </div>
  );
}
