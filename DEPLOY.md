# DelivAI — Deployment Guide (v3.0)

This guide outlines how to deploy DelivAI v3.0 live on the internet so buildathon evaluators can test it 24/7.

---

## 🏗️ Architecture

| Component | Host | Type | Notes |
|-----------|------|------|-------|
| **Backend** (FastAPI) | [Render](https://render.com) | Docker | Persistent SQLite (`delivai.db`) seeds on startup. |
| **Frontend** (Next.js) | [Vercel](https://vercel.com) | Next.js Build | Static CDN, handles Next.js router. |
| **Code** | GitHub | Git Repo | Clean code structure, ready for judges. |

---

## 💾 SQLite Persistence Note on Render Free Tier
Render Web Services run on ephemeral containers by default. This means:
*   The `delivai.db` SQLite database is initialized and seeded on startup.
*   If the service sleeps (after 15 minutes of inactivity on the free tier), the SQLite database resets.
*   **For Buildathon Demonstrations**: This is completely sufficient. It ensures judges always start with a clean run history and default metrics.
*   **For Production**: You can mount a persistent volume on Render (e.g. `/data`) and configure the SQLite DB path to `/data/delivai.db` to retain runs across restarts.

---

## Step 1 — Push to GitHub

Initialize git, add files, and push to a public GitHub repository.

```powershell
git init
git add .
git commit -m "DelivAI v3.0 (PRO) — Capgemini AgentifAI Buildathon 2026"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/delivai.git
git push -u origin main
```

---

## Step 2 — Deploy Backend (Render)

1.  Log in to [render.com](https://render.com) using your GitHub account.
2.  Click **New &rarr; Web Service** and select your `delivai` repo.
3.  Set the following configuration variables:
    *   **Name**: `delivai-api`
    *   **Root Directory**: `backend`
    *   **Runtime**: `Docker`
    *   **Dockerfile Path**: `Dockerfile`
    *   **Instance Type**: `Free`
4.  Configure the **Environment Variables**:
    *   `GROQ_API_KEY`: Your Groq API key from [console.groq.com](https://console.groq.com).
5.  Click **Create Web Service**.
6.  Once deployed, Render will provide a URL, e.g. `https://delivai-api.onrender.com`.
7.  Verify it works by visiting `https://delivai-api.onrender.com/health` (should return `{"status":"ok", "active_tasks": 0, "total_tasks": 0, ...}`).

---

## Step 3 — Deploy Frontend (Vercel)

1.  Log in to [vercel.com](https://vercel.com) using your GitHub account.
2.  Click **Add New &rarr; Project** and import the `delivai` repository.
3.  Set the following configuration variables:
    *   **Framework Preset**: `Next.js`
    *   **Root Directory**: `frontend`
4.  Configure the **Environment Variables**:
    *   `NEXT_PUBLIC_API_URL`: `https://delivai-api.onrender.com` (use your actual Render backend URL).
5.  Click **Deploy**.
6.  Vercel will build the React application and deploy it to a global CDN.

---

## 🔍 Validation Checklist for Judges

When submitting your buildathon project, provide the following checklist:

```text
Live Application:   https://delivai.vercel.app
GitHub Repository:  https://github.com/YOUR_USERNAME/delivai
API Telemetry:      https://delivai-api.onrender.com/health

Interactive Evaluation Flow:
1. Open the live demo.
2. Observe the glassmorphic analytics dashboard.
3. Click "Simulate Scenario Variables" at the top right.
4. Modify the metrics (e.g. increase ServiceNow incidents or lower sprint velocity) and click "Save".
5. Input a PM Goal (or click a Preset) and click "Run Agent Pipeline".
6. Observe the real-time WebSocket execution telemetry and Agent Intelligence Feed thoughts.
7. Triage the generated "Mitigation Roadmap" checklist.
8. Query the "AI Delivery Assistant" Chat Drawer (e.g., "Why is the health score so low?").
9. Download the compiled executive markdown report.
```
