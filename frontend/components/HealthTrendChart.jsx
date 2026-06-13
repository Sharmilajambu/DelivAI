import { useState, useEffect } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from "recharts";
import { getHistory } from "../utils/historyStore";

export default function HealthTrendChart({ project }) {
  const [data, setData] = useState([]);

  useEffect(() => {
    if (project) {
      const history = getHistory(project);
      
      // Map and format history data for Recharts
      const formatted = history.map((item, index) => {
        let label = `R${index + 1}`;
        try {
          if (item.timestamp) {
            const date = new Date(item.timestamp);
            label = date.toLocaleDateString([], { month: "short", day: "numeric" });
          }
        } catch (e) {}

        return {
          name: label,
          health: item.health_score ?? 50,
          timestamp: item.timestamp,
        };
      });

      setData(formatted);
    }
  }, [project]);

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-5 text-center text-xs text-gray-500 italic">
        No delivery history recorded yet. Run a pipeline audit to plot trend metrics.
      </div>
    );
  }

  // Calculate health score delta
  let deltaText = "";
  let deltaColor = "text-gray-400";
  if (data.length >= 2) {
    const current = data[data.length - 1].health;
    const previous = data[data.length - 2].health;
    const diff = current - previous;
    if (diff > 0) {
      deltaText = `Health score improved by +${diff} points since last run`;
      deltaColor = "text-emerald-400 font-bold";
    } else if (diff < 0) {
      deltaText = `Health score declined by ${diff} points — action required`;
      deltaColor = "text-red-400 font-bold";
    } else {
      deltaText = "Health score remained stable since last run";
      deltaColor = "text-gray-400 font-semibold";
    }
  } else if (data.length === 1) {
    deltaText = `Initial baseline run health score: ${data[0].health}/100`;
    deltaColor = "text-blue-400 font-semibold";
  }

  // Custom tooltips for charting
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-navy-950 border border-navy-700 p-2.5 rounded-lg text-xs shadow-md">
          <p className="font-bold text-gray-200">Audit Health</p>
          <p className="font-extrabold text-emerald-400 mt-1">{payload[0].value}/100</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-xl border border-navy-700/50 bg-navy-800/20 p-4 backdrop-blur-sm shadow-sm space-y-4 w-full">
      <div>
        <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
          📈 Health Trend Index
        </h3>
        <p className="text-[11px] text-gray-400 mt-1 font-medium">Trajectory of delivery health scores across runs</p>
      </div>

      <div className="h-44 w-full text-xs font-semibold">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.3} />
            <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
            <YAxis domain={[0, 100]} stroke="#64748b" tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={70} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Target', position: 'top', fill: '#10b981', fontSize: 9, fontWeight: 700 }} />
            <Line
              type="monotone"
              dataKey="health"
              stroke="#34d399"
              strokeWidth={3}
              activeDot={{ r: 6, strokeWidth: 0 }}
              dot={{ strokeWidth: 2, r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {deltaText && (
        <div className="text-center border-t border-navy-800/50 pt-3 text-[11px]">
          <p className={deltaColor}>{deltaText}</p>
        </div>
      )}
    </div>
  );
}
