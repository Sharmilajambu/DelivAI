import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import RunDashboard from "../../components/RunDashboard";
import { useTaskStatus } from "../../hooks/useTaskStatus";
import { syncNewActions } from "../../utils/actionStore";
import { generateAlerts } from "../../utils/alertEngine";
import { addToHistory } from "../../utils/historyStore";
import { fetchJson } from "../../lib/api";

export default function RunDetailPage() {
  const router = useRouter();
  const { id, tab } = router.query;
  const taskId = typeof id === "string" ? id : null;
  const activeTab = typeof tab === "string" ? tab : "overview";
  const { taskData } = useTaskStatus(taskId);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    setIsLive(taskData?.status === "running");
  }, [taskData?.status]);

  useEffect(() => {
    const processCompletedRun = async () => {
      if (!taskData || !["completed", "approved", "rejected"].includes(taskData.status)) return;

      const processedKey = `delivai_processed_${taskData.task_id}`;
      if (localStorage.getItem(processedKey) === "true") return;

      try {
        // 1. Sync new action items
        const newActions = taskData.risk_details?.action_items || [];
        syncNewActions(taskData.project, newActions, taskData.task_id);

        // 2. Load previous run to compare metrics for alert generation
        const tasks = await fetchJson("/tasks");
        const projectRuns = tasks.filter(
          (t) =>
            t.project === taskData.project &&
            t.task_id !== taskData.task_id &&
            ["completed", "approved", "rejected"].includes(t.status)
        );

        let prevRun = null;
        if (projectRuns.length > 0) {
          const prevDetails = await fetchJson(`/status/${projectRuns[0].task_id}`);
          prevRun = prevDetails;
        }

        // 3. Generate proactive system alerts
        generateAlerts(taskData.project, taskData, prevRun);

        // 4. Record health score metrics to trend history
        addToHistory(taskData.project, taskData);

        // Set processed flag
        localStorage.setItem(processedKey, "true");
      } catch (e) {
        console.error("Failed to post-process completed run metrics:", e);
      }
    };

    processCompletedRun();
  }, [taskData]);

  if (!taskId) return null;

  return (
    <Layout isLive={isLive}>
      <RunDashboard taskId={taskId} taskData={taskData} activeTab={activeTab} />
    </Layout>
  );
}
