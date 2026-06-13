import { useEffect } from "react";

export default function AlertDrawer({ isOpen, onClose, alerts, onMarkAllRead }) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const getAlertStyle = (type) => {
    switch (type) {
      case "CRITICAL":
        return {
          icon: "🚨",
          badge: "bg-red-500/10 text-red-400 border-red-500/20",
          border: "border-red-900/30 hover:border-red-500/30 bg-red-950/5",
        };
      case "WARNING":
        return {
          icon: "⚠️",
          badge: "bg-orange-500/10 text-orange-400 border-orange-500/20",
          border: "border-orange-900/30 hover:border-orange-500/30 bg-orange-950/5",
        };
      case "SUCCESS":
        return {
          icon: "✅",
          badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
          border: "border-emerald-900/30 hover:border-emerald-500/30 bg-emerald-950/5",
        };
      case "INFO":
      default:
        return {
          icon: "ℹ️",
          badge: "bg-blue-500/10 text-blue-400 border-blue-500/20",
          border: "border-blue-900/30 hover:border-blue-500/30 bg-blue-950/5",
        };
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return "";
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + " | " + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="relative w-full max-w-md h-full bg-navy-900 border-l border-navy-700 shadow-2xl flex flex-col z-10 animate-slideLeft">
        {/* Header */}
        <div className="p-5 border-b border-navy-700/50 flex items-center justify-between bg-navy-850">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔔</span>
            <div>
              <h2 className="text-base font-bold text-white">System Notifications</h2>
              <p className="text-[10px] text-gray-500 font-medium">DelivAI continuous delivery health updates</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="h-8 w-8 rounded-lg flex items-center justify-center border border-navy-700 hover:border-navy-500 text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Action Bar */}
        {alerts.length > 0 && (
          <div className="px-5 py-2.5 bg-navy-950 border-b border-navy-750 flex justify-between items-center text-xs">
            <span className="text-gray-400 font-semibold">{alerts.filter(a => !a.read).length} unread</span>
            <button 
              onClick={onMarkAllRead}
              className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors cursor-pointer"
            >
              Mark all read
            </button>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-gray-500 space-y-2">
              <span className="text-4xl">📭</span>
              <p className="text-sm font-bold text-gray-300">All clear!</p>
              <p className="text-xs max-w-xs">No health score anomalies or delivery violations detected at this time.</p>
            </div>
          ) : (
            alerts.map((alert, idx) => {
              const cfg = getAlertStyle(alert.type);
              return (
                <div 
                  key={alert.id || idx}
                  className={`p-4 rounded-xl border flex gap-3 transition-all ${cfg.border} ${!alert.read ? "ring-1 ring-emerald-500/20" : "opacity-80"}`}
                >
                  <span className="text-xl leading-none">{cfg.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border ${cfg.badge}`}>
                        {alert.type}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-navy-800 text-gray-400 border border-navy-700 font-bold">
                        {alert.project}
                      </span>
                    </div>
                    <p className="text-xs text-gray-200 font-medium leading-relaxed mb-1">{alert.message}</p>
                    <p className="text-[9px] text-gray-500 font-semibold">{formatTime(alert.timestamp)}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-navy-750 bg-navy-950 text-center text-[10px] text-gray-500 font-semibold leading-relaxed">
          DelivAI monitors project metrics continuously. Threshold violations will automatically generate warnings.
        </div>
      </div>

      <style jsx global>{`
        @keyframes slideLeft {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slideLeft {
          animation: slideLeft 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
}
