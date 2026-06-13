import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";

const RISK_COLORS = {
  Low: "bg-emerald-600/20 text-emerald-400 border-emerald-600/40",
  Medium: "bg-amber-600/20 text-amber-400 border-amber-600/40",
  High: "bg-orange-600/20 text-orange-400 border-orange-600/40",
  Critical: "bg-red-600/20 text-red-400 border-red-600/40",
};

const DOT_KEYFRAMES = `
  @keyframes fadein { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
`;

export default function ReportCard({
  taskId,
  report,
  riskLevel,
  healthScore,
  status,
  onStatusChange,
}) {
  const [actionStatus, setActionStatus] = useState(
    status === "approved" || status === "rejected" ? status : null
  );
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [role, setRole] = useState(null);
  
  // Download success toast & high risk approval dialog states
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showHighRiskConfirm, setShowHighRiskConfirm] = useState(false);

  useEffect(() => {
    const cached = localStorage.getItem("delivai_user");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setRole(parsed.role);
      } catch (e) {}
    }
  }, []);

  const canApproveReject = role === "super_admin" || role === "delivery_manager" || role === "project_manager";

  const showReport = ["completed", "approved", "rejected"].includes(status);
  if (!report || !showReport) return null;

  const handleAction = async (endpoint, body = {}) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId, ...body }),
      });
      if (!res.ok) throw new Error("Action failed");
      const data = await res.json();
      setActionStatus(data.status);
      setShowRejectForm(false);
      onStatusChange?.(data.status);
    } catch {
      setActionStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveClick = () => {
    if (riskLevel === "High" || riskLevel === "Critical") {
      setShowHighRiskConfirm(true);
    } else {
      handleAction("/report/approve", { comment: comment || undefined });
    }
  };

  const handleConfirmHighRiskApprove = () => {
    setShowHighRiskConfirm(false);
    handleAction("/report/approve", { comment: comment || undefined });
  };

  const handleDownload = () => {
    const blob = new Blob([report], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DelivAI-Report-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/report/${taskId}/download?format=pdf`);
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DelivAI-Report-${taskId.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      alert("Failed to download PDF: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const riskClass = RISK_COLORS[riskLevel] || RISK_COLORS.Medium;
  const isApproved = actionStatus === "approved" || (!actionStatus && status === "approved");
  const isRejected = actionStatus === "rejected" || (!actionStatus && status === "rejected");

  return (
    <>
      <style>{DOT_KEYFRAMES}</style>

      <div
        className="w-full rounded-xl border border-slate-700/40 bg-slate-900/30 backdrop-blur-sm shadow-sm overflow-hidden"
        style={{ animation: "fadein 0.25s ease" }}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-700/40 bg-black/20">
          <div>
            <h2 className="text-sm font-bold text-gray-200 uppercase tracking-widest flex items-center gap-2">
              <span>📊</span> Executive Delivery Report
            </h2>
            {healthScore != null && (
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                Algorithmic Health Index: {healthScore}/100
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {riskLevel && (
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${riskClass}`}>
                {riskLevel} Risk
              </span>
            )}
            {isApproved && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600/20 text-emerald-400 border border-emerald-600/40">
                ✓ Approved
              </span>
            )}
            {isRejected && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-600/20 text-red-400 border border-red-600/40">
                ✗ Rejected
              </span>
            )}
            <button
              onClick={handleCopy}
              className="text-[11px] px-3 py-1 rounded-lg border border-slate-700/60 text-slate-400 hover:text-gray-200 hover:border-slate-600 font-semibold transition-colors"
            >
              {copied ? "✓ Copied" : "📋 Copy"}
            </button>
            <button
              onClick={handleDownload}
              className="text-[11px] px-3 py-1 rounded-lg border border-slate-700/60 text-slate-400 hover:text-gray-200 hover:border-slate-600 font-semibold transition-colors"
            >
              ↓ Export .md
            </button>
            <button
              onClick={handleDownloadPDF}
              className="text-[11px] px-3 py-1 rounded-lg border border-slate-700/60 text-slate-400 hover:text-emerald-400 hover:border-emerald-600/50 font-semibold transition-colors"
            >
              ↓ Export PDF
            </button>
          </div>
        </div>

        {/* Report body */}
        <div className="px-6 py-5 max-h-[420px] overflow-y-auto prose prose-invert prose-sm max-w-none text-slate-300 report-content">
          <ReactMarkdown>{report}</ReactMarkdown>
        </div>

        {/* Approval footer — pending */}
        {!actionStatus && !isApproved && !isRejected && !showRejectForm && canApproveReject && (
          <div className="flex flex-wrap items-center gap-3 px-5 py-3.5 border-t border-slate-700/40 bg-black/20">
            <span className="text-[12px] text-slate-500 flex-1 min-w-[160px]">
              Human approval required before report is published
            </span>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional comment..."
              className="rounded-lg bg-slate-900 border border-slate-700/60 px-3 py-1.5 text-sm text-gray-200 placeholder-slate-600 outline-none focus:border-slate-500 w-48"
            />
            <button
              onClick={handleApproveClick}
              disabled={loading}
              className="px-5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              ✓ Approve & Publish
            </button>
            <button
              onClick={() => setShowRejectForm(true)}
              disabled={loading}
              className="px-5 py-1.5 rounded-lg bg-red-700/70 hover:bg-red-600 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              ✗ Reject
            </button>
          </div>
        )}

        {/* Reject form */}
        {showRejectForm && !actionStatus && (
          <div className="px-5 py-4 border-t border-slate-700/40 bg-black/20 space-y-3">
            <textarea
              placeholder="Rejection reason (required for audit trail)..."
              rows={2}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-lg bg-slate-900 border border-slate-700/60 px-3 py-2 text-sm text-gray-200 placeholder-slate-600 outline-none focus:border-slate-500 resize-none"
            />
            <div className="flex gap-3">
              <button
                onClick={() =>
                  handleAction("/report/reject", {
                    reason: comment || "No reason provided",
                  })
                }
                disabled={loading}
                className="px-5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                Confirm Reject
              </button>
              <button
                onClick={() => setShowRejectForm(false)}
                className="px-5 py-1.5 rounded-lg border border-slate-700/60 text-slate-400 hover:text-gray-200 text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Post-action banner */}
        {(isApproved || isRejected) && (
          <div
            className={`px-5 py-3.5 border-t border-slate-700/40 flex items-center gap-2 ${isApproved ? "bg-emerald-950/30" : "bg-red-950/20"
              }`}
          >
            <span
              className={`text-sm font-medium ${isApproved ? "text-emerald-400" : "text-red-400"
                }`}
            >
              {isApproved
                ? "✓ Report approved and published to stakeholders"
                : "✗ Report rejected — pipeline will re-run with updated parameters"}
            </span>
          </div>
        )}

        {/* Error state */}
        {actionStatus === "error" && (
          <div className="px-5 py-3 border-t border-slate-700/40 bg-red-950/20">
            <span className="text-sm text-red-400">Failed to submit action. Please try again.</span>
          </div>
        )}
      </div>

      {/* High Risk Approval Warning Dialog */}
      {showHighRiskConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div 
            className="bg-navy-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full mx-4 shadow-2xl relative"
            style={{ 
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(239, 68, 68, 0.2)",
              animation: "fadein 0.2s ease"
            }}
          >
            <div className="flex items-center gap-2 text-red-400 mb-3 font-bold text-sm">
              <span className="text-base">⚠️</span> Warning: High Risk Action
            </div>
            <p className="text-xs text-gray-300 mb-6 leading-relaxed">
              Approve at your own risk. Approving this report bypasses automated safeguards.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowHighRiskConfirm(false)}
                className="px-4 py-2 text-xs rounded-lg border border-navy-700 text-gray-400 hover:text-gray-200 transition-colors font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmHighRiskApprove}
                className="px-4 py-2 text-xs rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold transition-colors shadow-lg shadow-red-600/10 hover:shadow-red-500/20"
              >
                Approve Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Download Successful Toast Notification */}
      {downloadSuccess && (
        <div 
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 bg-emerald-950 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-xl shadow-lg shadow-emerald-500/10"
          style={{ 
            boxShadow: "0 10px 30px rgba(16, 185, 129, 0.1)",
            animation: "fadein 0.3s ease" 
          }}
        >
          <span className="text-lg">📥</span>
          <div>
            <p className="text-xs font-bold">Download Successful</p>
            <p className="text-[10px] text-emerald-500/75">Report saved to your Downloads folder</p>
          </div>
        </div>
      )}
    </>
  );
}