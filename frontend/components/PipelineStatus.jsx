import { useState, useEffect } from 'react';

const STEPS_META = [
  { 
    name: 'Supervisor', 
    key: 'supervisor',
    icon: '🎯', 
    desc: 'Decomposing goal and coordinating downstream pipeline',
    runningMsg: 'Supervisor is analyzing project scope & initializing agents...'
  },
  { 
    name: 'Goal Intelligence Agent', 
    key: 'goal_intelligence',
    icon: '🧠', 
    desc: 'Analyzing semantic constraints and goal clarity',
    runningMsg: 'Clarity Engine is analyzing goal specificity and domain rules...'
  },
  { 
    name: 'Risk Analysis Agent', 
    key: 'risk_analysis',
    icon: '⚡', 
    desc: 'Evaluating operational and compliance threats',
    runningMsg: 'Risk Engine is scanning 47 risk patterns for healthcare goals...'
  },
  { 
    name: 'KPI & Metrics Agent', 
    key: 'kpi_metrics',
    icon: '📊', 
    desc: 'Deriving targets and tracking parameters',
    runningMsg: 'KPI Compiler is mapping measurement baselines and frequencies...'
  },
  { 
    name: 'Timeline & Milestone Agent', 
    key: 'timeline_milestone',
    icon: '📅', 
    desc: 'Decomposing milestones and feasibility check',
    runningMsg: 'Roadmap Builder is scheduling implementation phases...'
  },
  { 
    name: 'Stakeholder Intelligence Agent', 
    key: 'stakeholder_intelligence',
    icon: '👥', 
    desc: 'Mapping department alignment and communications',
    runningMsg: 'Stakeholder Analyst is mapping alignment sentiment and outreach plans...'
  },
  { 
    name: 'Report Generator', 
    key: 'report_generator',
    icon: '📝', 
    desc: 'Synthesizing report and PM action items',
    runningMsg: 'Executive Composer is synthesizing agent telemetry into a PDF report...'
  },
];

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1 ml-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400"
          style={{ animation: `dotpulse 1.2s ease-in-out ${i * 0.2}s infinite` }}
        />
      ))}
    </span>
  );
}

const DOT_KEYFRAMES = `
  @keyframes dotpulse {
    0%, 80%, 100% { transform: scale(0); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

export default function PipelineStatus({ steps = [], taskStatus, durationSeconds, agentOutputs = {}, taskId = null, streamingMessages: externalStreamingMessages = {} }) {
  const [expanded, setExpanded] = useState(null);
  const [streamingMessages, setStreamingMessages] = useState(externalStreamingMessages);
  const [typewriterText, setTypewriterText] = useState({});

  // Update streaming messages from external prop
  useEffect(() => {
    setStreamingMessages(externalStreamingMessages);
  }, [externalStreamingMessages]);

  // Typewriter effect for streaming messages
  useEffect(() => {
    Object.entries(streamingMessages).forEach(([agentKey, message]) => {
      if (message && !typewriterText[agentKey]) {
        let index = 0;
        const text = message;
        const interval = setInterval(() => {
          setTypewriterText(prev => ({
            ...prev,
            [agentKey]: text.slice(0, index + 1)
          }));
          index += 2; // Type 2 characters at a time for faster effect
          if (index >= text.length) {
            clearInterval(interval);
          }
        }, 30);
        return () => clearInterval(interval);
      }
    });
  }, [streamingMessages]);

  const getStep = (name) => steps.find((s) => s.name === name) || { status: 'waiting', duration_ms: null };

  const completed = STEPS_META.filter((m) => getStep(m.name).status === 'completed').length;
  const progress = Math.round((completed / STEPS_META.length) * 100);
  const isRunning = taskStatus === 'running';
  const isDone = taskStatus === 'completed';

  const toggleExpand = (name) => {
    const step = getStep(name);
    if (step.status !== 'completed') return;
    setExpanded((prev) => (prev === name ? null : name));
  };

  return (
    <>
      <style>{DOT_KEYFRAMES}</style>

      <div className="w-full rounded-2xl border border-navy-700/50 bg-navy-800/10 backdrop-blur-md p-5 shadow-lg">

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">
              🤖 Multi-Agent Pipeline Status
            </span>
            {isRunning && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" />
                DECOMPOSING GOAL...
              </span>
            )}
            {isDone && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-600/10 text-emerald-400 border border-emerald-500/20">
                ✓ ALL AGENTS COMPLETE
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {isDone && durationSeconds != null && (
              <span className="text-xs font-mono text-emerald-400">{durationSeconds}s total</span>
            )}
            <span
              className={`text-2xl font-black tracking-tight ${isDone ? 'text-emerald-400' : isRunning ? 'text-blue-400' : 'text-slate-500'}`}
            >
              {progress}%
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 rounded-full bg-navy-950 mb-1.5 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progress}%`,
              background: isDone
                ? 'linear-gradient(90deg, #10b981, #34d399)'
                : isRunning
                  ? 'linear-gradient(90deg, #3b82f6, #60a5fa)'
                  : '#1e293b',
            }}
          />
        </div>
        <div className="flex justify-between mb-5">
          <span className="text-[11px] text-gray-500">
            {completed} of {STEPS_META.length} agents finished execution
          </span>
        </div>

        {/* Steps */}
        <div className="space-y-2.5">
          {STEPS_META.map((meta, idx) => {
            const step = getStep(meta.name);
            const isDoneStep = step.status === 'completed';
            const isActiveStep = step.status === 'running';
            const isFailedStep = step.status === 'failed';
            const isExpanded = expanded === meta.name;
            const isLast = idx === STEPS_META.length - 1;
            
            const stepTime =
              step.duration_ms != null
                ? (step.duration_ms / 1000).toFixed(1)
                : step.time != null
                  ? step.time
                  : null;

            // Fetch agent output parameters from central payload
            const agentData = agentOutputs[meta.key] || {};
            const tokens = agentData.tokensUsed || null;
            const explanation = agentData.plainEnglishSummary || '';
            const reasoning = agentData.reasoning || '';

            return (
              <div key={meta.name}>
                {/* Step row */}
                <div
                  onClick={() => toggleExpand(meta.name)}
                  className={`flex items-center gap-3 px-3 py-3 rounded-xl border transition-all duration-300 ${
                    isDoneStep
                      ? 'bg-emerald-950/10 border-emerald-900/30 cursor-pointer hover:bg-emerald-950/20'
                      : isActiveStep
                        ? 'bg-blue-950/10 border-blue-500/30 cursor-default animate-pulse'
                        : 'bg-navy-900/10 border-transparent cursor-default'
                  }`}
                  role={isDoneStep ? "button" : "status"}
                  aria-label={`${meta.name} status: ${step.status}`}
                  aria-expanded={isExpanded}
                  tabIndex={isDoneStep ? 0 : -1}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleExpand(meta.name);
                    }
                  }}
                >
                  {/* Status circle */}
                  <div
                    className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center border text-xs font-bold ${
                      isDoneStep
                        ? 'bg-emerald-900/40 border-emerald-700/40 text-emerald-400'
                        : isFailedStep
                          ? 'bg-red-900/40 border-red-700/40 text-red-400'
                          : isActiveStep
                            ? 'bg-blue-900/40 border-blue-600/40 text-blue-400'
                            : 'bg-navy-900 border-navy-700 text-gray-500'
                    }`}
                  >
                    {isDoneStep ? (
                      '✓'
                    ) : isFailedStep ? (
                      '✗'
                    ) : isActiveStep ? (
                      <span className="animate-spin text-sm" style={{ display: 'inline-block' }}>⟳</span>
                    ) : (
                      <span>{idx + 1}</span>
                    )}
                  </div>

                  {/* Icon + name + desc */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">{meta.icon}</span>
                      <span
                        className={`text-[13px] font-bold ${
                          isDoneStep
                            ? 'text-gray-200'
                            : isActiveStep
                              ? 'text-blue-400'
                              : 'text-gray-500'
                        }`}
                      >
                        {meta.name}
                      </span>
                      {isActiveStep && <ThinkingDots />}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                      {isActiveStep ? (
                        <span className="text-blue-300 font-semibold animate-pulse">
                          {typewriterText[meta.key] || streamingMessages[meta.key] || meta.runningMsg}
                          {streamingMessages[meta.key] && !typewriterText[meta.key] && <span className="animate-pulse">|</span>}
                        </span>
                      ) : (
                        meta.desc
                      )}
                    </p>
                  </div>

                  {/* Right side */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {stepTime != null && (
                      <span className="text-[11px] font-mono text-gray-400 font-bold">{stepTime}s</span>
                    )}
                    {isDoneStep && (
                      <div className="flex items-center gap-1.5">
                        {tokens && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-navy-950 text-gray-500 font-mono">
                            {tokens} tokens
                          </span>
                        )}
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-800/40">
                          Done
                        </span>
                        <span className="text-[12px] text-gray-500">{isExpanded ? '▲' : '▼'}</span>
                      </div>
                    )}
                    {isFailedStep && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-950/40 text-red-400 border border-red-800/40">
                        Failed
                      </span>
                    )}
                    {isActiveStep && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-blue-950 text-blue-400 font-bold">Running</span>
                    )}
                    {!isDoneStep && !isFailedStep && !isActiveStep && (
                      <span className="text-[10px] text-gray-600 font-bold uppercase tracking-wider">Waiting</span>
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && isDoneStep && (
                  <div
                    className="mx-0 mb-1.5 ml-10 p-4 rounded-xl border border-navy-800 bg-navy-900/60 text-xs text-gray-300 space-y-3 shadow-inner"
                    style={{ animation: 'fadein 0.18s ease' }}
                  >
                    <div>
                      <h4 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">
                        📢 What This Means For Your Goal
                      </h4>
                      <p className="text-gray-300 leading-relaxed bg-emerald-950/5 p-2.5 rounded-lg border border-emerald-900/20">
                        {explanation || "Agent analysis processed successfully. Expand reasoning details below."}
                      </p>
                    </div>

                    {reasoning && (
                      <div>
                        <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">
                          🧠 Expert Reasoning & Steps
                        </h4>
                        <p className="text-gray-400 leading-relaxed bg-navy-950/40 p-2.5 rounded-lg border border-navy-800 italic">
                          {reasoning}
                        </p>
                      </div>
                    )}

                    {agentData.actionableInsights && agentData.actionableInsights.length > 0 && (
                      <div>
                        <h4 className="text-[10px] font-bold text-amber-400 uppercase tracking-widest mb-1">
                          ⚡ Actionable Insights
                        </h4>
                        <ul className="text-gray-300 leading-relaxed bg-amber-950/5 p-2.5 rounded-lg border border-amber-900/20 space-y-1">
                          {agentData.actionableInsights.map((insight, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-amber-400">•</span>
                              <span>{insight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Connector line */}
                {!isLast && (
                  <div
                    className="ml-[26px] my-0.5"
                    style={{
                      width: 1.5,
                      height: 8,
                      background: isDoneStep
                        ? 'rgba(16,185,129,0.3)'
                        : 'rgba(30,41,59,0.5)',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}