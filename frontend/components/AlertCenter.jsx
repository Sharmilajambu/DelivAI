import { useEffect, useState } from "react";
import { getAlerts } from "../utils/alertEngine";

export default function AlertCenter({ project }) {
  const [alerts, setAlerts] = useState([]);

  const loadAlerts = () => {
    if (project) {
      setAlerts(getAlerts(project).slice(0, 5)); // show top 5 in sidebar
    }
  };

  useEffect(() => {
    loadAlerts();
    const interval = setInterval(loadAlerts, 4000);
    return () => clearInterval(interval);
  }, [project]);

  const getAlertBadge = (type) => {
    switch (type) {
      case "CRITICAL":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "WARNING":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20";
      case "SUCCESS":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "INFO":
      default:
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  return (
    <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-4 backdrop-blur-sm shadow-sm space-y-4">
      <div>
        <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
          📡 Continuous Monitoring
        </h3>
        <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
          DelivAI monitors your delivery health continuously. Alerts are raised automatically when thresholds are breached — you don't need to run a report to know something is wrong.
        </p>
      </div>

      <div className="border-t border-navy-800 pt-3 space-y-2.5">
        {alerts.length === 0 ? (
          <div className="text-center py-4 text-[10px] text-gray-500 italic">
            Monitoring active. No anomalies detected in current cycle.
          </div>
        ) : (
          alerts.map((alert, idx) => (
            <div key={alert.id || idx} className="p-2.5 rounded-lg bg-navy-900/40 border border-navy-800 text-[11px] space-y-1">
              <div className="flex justify-between items-center">
                <span className={`text-[8px] font-extrabold uppercase px-1 py-0.2 rounded border ${getAlertBadge(alert.type)}`}>
                  {alert.type}
                </span>
                <span className="text-[9px] text-gray-500">
                  {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                </span>
              </div>
              <p className="text-gray-300 font-medium leading-normal">{alert.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
