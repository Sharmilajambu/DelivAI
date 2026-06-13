import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE, WS_BASE } from "../lib/api";

export function useTaskStatus(taskId) {
  const [taskData, setTaskData] = useState(null);
  const wsRef = useRef(null);

  const pollStatus = useCallback(async (id) => {
    try {
      const res = await fetch(`${API_BASE}/status/${id}`);
      if (!res.ok) return null;
      const data = await res.json();
      setTaskData(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!taskId) return;

    pollStatus(taskId);

    const terminal = new Set(["completed", "failed", "approved", "rejected"]);
    let ws;
    try {
      const jwt = typeof window !== "undefined" ? localStorage.getItem("delivai_jwt") : null;
      ws = new WebSocket(`${WS_BASE}/ws/${taskId}${jwt ? `?token=${jwt}` : ""}`);
      wsRef.current = ws;
      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "task_update" && msg.data) {
          setTaskData(msg.data);
        }
      };
    } catch {
      /* fallback to polling */
    }

    const interval = setInterval(async () => {
      const data = await pollStatus(taskId);
      if (data && terminal.has(data.status)) {
        clearInterval(interval);
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      if (ws && ws.readyState <= 1) ws.close();
    };
  }, [taskId, pollStatus]);

  return { taskData, refresh: () => pollStatus(taskId) };
}
