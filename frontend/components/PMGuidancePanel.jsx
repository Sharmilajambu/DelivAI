import { useState } from "react";

const GUIDANCE_DATA = {
  health_score: {
    title: "🏥 Health & Feasibility Score",
    meaning: "The calculated viability of your project goal. It averages Clarity, Risk Exposure, Timeline Feasibility, and KPI Completeness.",
    benchmark: "Good: >80. If below 60, review the timeline constraints or add mitigations.",
    tip: "A low score means you need to add concrete phases or mitigate high-impact risks like team adoption."
  },
  goal_clarity: {
    title: "🧠 Goal Clarity Score",
    meaning: "Measures how specific and clear the goal is (e.g. including target metrics like '25%' and a timeline like '6 months').",
    benchmark: "Good: >85. Re-phrase goals to include quantifiable targets and clear scope.",
    tip: "Clarify the target audience and timeline to instantly boost this score."
  },
  risk_score: {
    title: "⚡ Risk Exposure Score",
    meaning: "Estimated threat likelihood and impact across Human, Process, Technical, Compliance, and Timeline risks.",
    benchmark: "Good: <30. Scores above 60 indicate that critical compliance or behavioral blockers threaten execution.",
    tip: "Look at the Risk Matrix to resolve the High-Likelihood / High-Impact threats first."
  },
  timeline_feasibility: {
    title: "📅 Timeline Feasibility",
    meaning: "The probability of hitting the timeline given project complexity, dependencies, and onboarding tasks.",
    benchmark: "Good: >75%. If your timeline is extremely compressed, this score drops.",
    tip: "To improve this, schedule training tasks early in Phase 1."
  },
  kpi_completeness: {
    title: "📊 KPI Completeness",
    meaning: "Shows if the derived KPIs cover all dimensions of the goal (delivery, compliance, quality, and tracking).",
    benchmark: "Good: >80%. Ensure both lagging indicators (infection rates) and leading indicators (checklist audits) are tracked.",
    tip: "Add operational tracking audits to ensure baseline tracking is complete."
  },
  stakeholder_sentiment: {
    title: "👥 Stakeholder Alignment",
    meaning: "Overall alignment and interest rating of key stakeholders mapped from the domain.",
    benchmark: "Good: >70%. Low sentiment signals critical resistance from key operators (e.g. OR Nurse Lead).",
    tip: "Draft a communications routine to report weekly progress to high-influence stakeholders."
  }
};

export default function PMGuidancePanel({ activeKey, taskData, onSelectTab }) {
  const [activeStep, setActiveStep] = useState(0);

  const guide = GUIDANCE_DATA[activeKey] || {
    title: "💡 Interactive Guide",
    meaning: "Hover over or click on any metric card, chart, or agent status to see context-aware PM advice here.",
    benchmark: "Clicking metrics updates this panel automatically.",
    tip: "Use this panel to translate complex AI metrics into actionable leadership steps."
  };

  const recommendedAction = taskData?.risk_details?.recommended_action || 
    (taskData?.metrics?.risks_list?.[0]?.mitigation) || 
    "Set up a kickoff meeting with key stakeholders to align on goal requirements.";

  const onboardingSteps = [
    { label: "Understand your goal score", tab: "overview", tip: "Look at the Health Score breakdown on the dashboard to see your goal's starting clarity." },
    { label: "Review execution risks", tab: "analytics", tip: "Inspect the 2x2 Risk Heatmap under the Analytics tab to find high-impact blockers." },
    { label: "Check your KPIs", tab: "report", tip: "Read the KPIs section to confirm tracking methods, targets, and frequencies." },
    { label: "Download your action plan", tab: "report", tip: "Scroll to the PM Action Plan and export the PDF to share with your steering committee." }
  ];

  return (
    <div className="w-full bg-navy-900 border border-navy-700/60 rounded-2xl shadow-xl overflow-hidden flex flex-col font-sans">
      {/* Header */}
      <div className="p-4 bg-navy-850 border-b border-navy-700/50">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <span>🎯</span> PM Guidance Control
        </h3>
        <p className="text-[10px] text-gray-500 font-medium mt-0.5">Real-time coaching & onboarding assistant</p>
      </div>

      <div className="p-5 flex-1 space-y-6">
        {/* Onboarding Wizard */}
        <div className="space-y-3 p-4 bg-navy-950/40 rounded-xl border border-navy-800">
          <h4 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
            🚀 Onboarding Path
          </h4>
          <div className="space-y-2.5">
            {onboardingSteps.map((step, idx) => {
              const isCompleted = activeStep > idx;
              const isActive = activeStep === idx;
              return (
                <div key={idx} className="flex gap-2 items-start text-xs">
                  <button
                    onClick={() => {
                      setActiveStep(idx);
                      if (onSelectTab) onSelectTab(step.tab);
                    }}
                    className={`h-4.5 w-4.5 rounded-full shrink-0 flex items-center justify-center font-bold text-[9px] border transition-all cursor-pointer ${
                      isCompleted ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" :
                      isActive ? "bg-emerald-500 border-emerald-500 text-navy-950 shadow-md shadow-emerald-500/20 animate-pulse" :
                      "bg-navy-900 border-navy-700 text-gray-500"
                    }`}
                  >
                    {isCompleted ? "✓" : idx + 1}
                  </button>
                  <div className="space-y-0.5">
                    <span 
                      onClick={() => {
                        setActiveStep(idx);
                        if (onSelectTab) onSelectTab(step.tab);
                      }}
                      className={`font-semibold cursor-pointer hover:text-emerald-400 transition-colors ${
                        isActive ? "text-white" : isCompleted ? "text-gray-400" : "text-gray-600"
                      }`}
                    >
                      {step.label}
                    </span>
                    {isActive && (
                      <p className="text-[10px] text-gray-400 leading-tight mt-1 animate-fadeIn">
                        {step.tip}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {activeStep < onboardingSteps.length && (
            <button
              onClick={() => setActiveStep(prev => prev + 1)}
              className="w-full text-center text-[10px] py-1.5 mt-2 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/30 hover:border-emerald-500/50 text-emerald-400 font-bold rounded-lg transition-all cursor-pointer"
            >
              Next Step &rarr;
            </button>
          )}
          {activeStep === onboardingSteps.length && (
            <button
              onClick={() => setActiveStep(0)}
              className="w-full text-center text-[10px] py-1.5 mt-2 bg-navy-800 hover:bg-navy-700 border border-navy-700 text-gray-400 font-bold rounded-lg transition-all cursor-pointer"
            >
              Restart Guide
            </button>
          )}
        </div>

        {/* Contextual Metric Explanation */}
        <div className="space-y-3 p-4 bg-navy-950/40 rounded-xl border border-navy-800">
          <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
            {guide.title}
          </h4>
          <div className="space-y-2 text-xs leading-relaxed">
            <p className="text-gray-300 font-medium">{guide.meaning}</p>
            <div className="border-t border-navy-800/60 pt-2 space-y-1">
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Benchmark Standard</p>
              <p className="text-gray-400 italic">{guide.benchmark}</p>
            </div>
            <div className="border-t border-navy-800/60 pt-2 space-y-1">
              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Strategic Recommendation</p>
              <p className="text-gray-400">{guide.tip}</p>
            </div>
          </div>
        </div>

        {/* AI-Generated Next Best Action */}
        <div className="space-y-2.5 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
          <h4 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
            ⚡ Next Best Action
          </h4>
          <p className="text-xs text-gray-200 leading-normal font-semibold">
            {recommendedAction}
          </p>
          <p className="text-[9px] text-amber-500/60 leading-none">
            Update dynamically as pipeline completes
          </p>
        </div>
      </div>
    </div>
  );
}
