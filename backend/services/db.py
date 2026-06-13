import sqlite3
import json
import os

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "delivai.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def db_init():
    conn = get_db()
    cursor = conn.cursor()
    # Create tasks table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            task_id TEXT PRIMARY KEY,
            status TEXT,
            goal TEXT,
            project TEXT,
            priority TEXT,
            risk_level TEXT,
            health_score INTEGER,
            created_at TEXT,
            completed_at TEXT,
            duration_seconds REAL,
            error TEXT,
            approval_comment TEXT,
            rejection_reason TEXT,
            steps TEXT,
            report TEXT,
            risk_details TEXT,
            metrics TEXT,
            agent_outputs TEXT,
            events TEXT
        )
    """)
    # Create project_configs table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS project_configs (
            project TEXT PRIMARY KEY,
            configuration TEXT
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS document_chunks (
            chunk_id TEXT PRIMARY KEY,
            task_id TEXT NOT NULL,
            source TEXT,
            content TEXT,
            tokens TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS chat_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id TEXT NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            citations TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS action_items (
            id TEXT PRIMARY KEY,
            task_id TEXT NOT NULL,
            source TEXT,
            text TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            assignee TEXT DEFAULT 'Delivery Manager',
            priority TEXT DEFAULT 'Medium',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Create users table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            project_name TEXT NOT NULL,
            role TEXT NOT NULL,
            is_active INTEGER DEFAULT 1
        )
    """)
    conn.commit()
    
    # Seed default project configurations if empty
    cursor.execute("SELECT COUNT(*) FROM project_configs")
    if cursor.fetchone()[0] == 0:
        try:
            from mock_apis.mock_data import PROJECTS
            for proj, config in PROJECTS.items():
                cursor.execute(
                    "INSERT INTO project_configs (project, configuration) VALUES (?, ?)",
                    (proj, json.dumps(config))
                )
            conn.commit()
        except Exception as e:
            print("Failed to seed database from mock_data:", e)
            
    conn.close()
    
    # Seed admin user
    try:
        seed_admin()
    except Exception as e:
        print("Failed to seed admin user:", e)

def seed_admin():
    admin_email = os.getenv("ADMIN_EMAIL", "admin@delivai.com")
    admin_password = os.getenv("ADMIN_PASSWORD", "Admin@123")
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (admin_email,))
    existing = cursor.fetchone()
    
    if not existing:
        import bcrypt
        is_already_hashed = admin_password.startswith("$2") and len(admin_password) == 60
        if is_already_hashed:
            password_hash = admin_password
        else:
            password_hash = bcrypt.hashpw(admin_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        
        cursor.execute(
            "INSERT INTO users (name, email, password_hash, project_name, role, is_active) VALUES (?, ?, ?, ?, ?, 1)",
            ("Admin", admin_email, password_hash, "All", "admin")
        )
        conn.commit()
    conn.close()

def get_task(task_id: str) -> dict | None:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks WHERE task_id = ?", (task_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    
    task = dict(row)
    for json_field in ["steps", "risk_details", "metrics", "agent_outputs", "events"]:
        if task.get(json_field):
            try:
                task[json_field] = json.loads(task[json_field])
            except Exception:
                task[json_field] = [] if json_field in ["steps", "events"] else {}
        else:
            task[json_field] = [] if json_field in ["steps", "events"] else {}
    return task

def save_task(task_id: str, task: dict):
    conn = get_db()
    cursor = conn.cursor()
    
    steps = json.dumps(task.get("steps") or [])
    risk_details = json.dumps(task.get("risk_details") or {})
    metrics = json.dumps(task.get("metrics") or {})
    agent_outputs = json.dumps(task.get("agent_outputs") or {})
    events = json.dumps(task.get("events") or [])
    
    cursor.execute("""
        INSERT INTO tasks (
            task_id, status, goal, project, priority, risk_level, health_score,
            created_at, completed_at, duration_seconds, error,
            approval_comment, rejection_reason, steps, report,
            risk_details, metrics, agent_outputs, events
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(task_id) DO UPDATE SET
            status=excluded.status,
            risk_level=excluded.risk_level,
            health_score=excluded.health_score,
            completed_at=excluded.completed_at,
            duration_seconds=excluded.duration_seconds,
            error=excluded.error,
            approval_comment=excluded.approval_comment,
            rejection_reason=excluded.rejection_reason,
            steps=excluded.steps,
            report=excluded.report,
            risk_details=excluded.risk_details,
            metrics=excluded.metrics,
            agent_outputs=excluded.agent_outputs,
            events=excluded.events
    """, (
        task_id, task.get("status"), task.get("goal"), task.get("project"), task.get("priority"),
        task.get("risk_level"), task.get("health_score"), task.get("created_at"), task.get("completed_at"),
        task.get("duration_seconds"), task.get("error"), task.get("approval_comment"), task.get("rejection_reason"),
        steps, task.get("report"), risk_details, metrics, agent_outputs, events
    ))
    conn.commit()
    conn.close()

def list_tasks(limit: int = 20) -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT task_id, goal, project, status, risk_level, health_score, created_at FROM tasks ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_project_config(project: str) -> dict:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT configuration FROM project_configs WHERE project = ?", (project,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return json.loads(row["configuration"])
    try:
        from mock_apis.mock_data import PROJECTS
        return PROJECTS.get(project, PROJECTS["BFSI"])
    except Exception:
        return {}

def save_project_config(project: str, config: dict):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO project_configs (project, configuration) VALUES (?, ?)
        ON CONFLICT(project) DO UPDATE SET configuration=excluded.configuration
    """, (project, json.dumps(config)))
    conn.commit()
    conn.close()

def get_all_project_configs() -> dict:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT project, configuration FROM project_configs")
    rows = cursor.fetchall()
    conn.close()
    return {row["project"]: json.loads(row["configuration"]) for row in rows}

def clear_chunks(task_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM document_chunks WHERE task_id = ?", (task_id,))
    conn.commit()
    conn.close()


def save_chunks(task_id: str, rows: list[dict]):
    conn = get_db()
    cursor = conn.cursor()
    for row in rows:
        cursor.execute(
            "INSERT INTO document_chunks (chunk_id, task_id, source, content, tokens) VALUES (?, ?, ?, ?, ?)",
            (row["chunk_id"], task_id, row["source"], row["content"], row["tokens"]),
        )
    conn.commit()
    conn.close()


def get_chunks(task_id: str) -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT chunk_id, source, content, tokens FROM document_chunks WHERE task_id = ?", (task_id,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def save_chat_message(task_id: str, role: str, content: str, citations: list | None = None):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO chat_messages (task_id, role, content, citations) VALUES (?, ?, ?, ?)",
        (task_id, role, content, json.dumps(citations or [])),
    )
    conn.commit()
    conn.close()


def get_chat_history(task_id: str, limit: int = 50) -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT role, content, citations, created_at FROM chat_messages WHERE task_id = ? ORDER BY id ASC LIMIT ?",
        (task_id, limit),
    )
    rows = cursor.fetchall()
    conn.close()
    result = []
    for r in rows:
        item = {"role": r["role"], "content": r["content"], "created_at": r["created_at"]}
        if r["citations"]:
            try:
                item["citations"] = json.loads(r["citations"])
            except Exception:
                item["citations"] = []
        result.append(item)
    return result


def seed_action_items(task_id: str, task: dict):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM action_items WHERE task_id = ?", (task_id,))

    items = []
    outputs = task.get("agent_outputs") or {}
    report_gen = outputs.get("report_generator") or {}
    report_out = report_gen.get("output") or {}
    action_plan = report_out.get("action_plan") or {}

    # Seed from PM Action Plan
    today_items = action_plan.get("today") or []
    for i, item in enumerate(today_items):
        items.append((f"{task_id}-plan-today-{i}", task_id, "Action Plan (Today)", item, 0, "Project Manager", "Critical"))

    week_items = action_plan.get("this_week") or []
    for i, item in enumerate(week_items):
        items.append((f"{task_id}-plan-week-{i}", task_id, "Action Plan (This Week)", item, 0, "Project Manager", "High"))

    month_items = action_plan.get("this_month") or []
    for i, item in enumerate(month_items):
        items.append((f"{task_id}-plan-month-{i}", task_id, "Action Plan (This Month)", item, 0, "Project Manager", "Medium"))

    # Seed from Risk Mitigations
    risk_an = outputs.get("risk_analysis") or {}
    risk_out = risk_an.get("output") or {}
    for i, r in enumerate(risk_out.get("risks") or []):
        mit_text = f"Mitigate: {r.get('description')} -> {r.get('mitigation')}"
        prio = r.get("likelihood", "Medium")
        items.append((f"{task_id}-risk-mit-{i}", task_id, "Risk Mitigation", mit_text, 0, "Ops Lead", prio))

    # Fallback to recommended action if nothing else exists
    risk_details = task.get("risk_details") or {}
    if not items and risk_details.get("recommended_action"):
        items.append((f"{task_id}-risk-fallback", task_id, "AI Analyst", risk_details["recommended_action"], 0, "Delivery Manager", "High"))

    for item in items:
        cursor.execute(
            "INSERT INTO action_items (id, task_id, source, text, completed, assignee, priority) VALUES (?, ?, ?, ?, ?, ?, ?)",
            item,
        )
    conn.commit()
    conn.close()


def get_action_items(task_id: str) -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT id, source, text, completed, assignee, priority, created_at FROM action_items WHERE task_id = ? ORDER BY created_at ASC",
        (task_id,),
    )
    rows = cursor.fetchall()
    conn.close()
    
    if not rows:
        task = get_task(task_id)
        if task and task.get("status") in ("completed", "approved", "rejected"):
            try:
                seed_action_items(task_id, task)
                conn = get_db()
                cursor = conn.cursor()
                cursor.execute(
                    "SELECT id, source, text, completed, assignee, priority, created_at FROM action_items WHERE task_id = ? ORDER BY created_at ASC",
                    (task_id,),
                )
                rows = cursor.fetchall()
                conn.close()
            except Exception as e:
                print("Failed to auto-seed action items in get_action_items:", e)

    return [
        {
            "id": r["id"],
            "source": r["source"],
            "text": r["text"],
            "completed": bool(r["completed"]),
            "assignee": r["assignee"],
            "priority": r["priority"],
            "created_at": r["created_at"],
        }
        for r in rows
    ]


def update_action_item(task_id: str, item_id: str, updates: dict) -> dict | None:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM action_items WHERE task_id = ? AND id = ?", (task_id, item_id))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    completed = int(updates.get("completed", row["completed"]))
    assignee = updates.get("assignee", row["assignee"])
    cursor.execute(
        "UPDATE action_items SET completed = ?, assignee = ? WHERE task_id = ? AND id = ?",
        (completed, assignee, task_id, item_id),
    )
    conn.commit()
    conn.close()
    return {
        "id": item_id,
        "source": row["source"],
        "text": row["text"],
        "completed": bool(completed),
        "assignee": assignee,
        "priority": row["priority"],
    }


def get_all_tasks() -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tasks")
    rows = cursor.fetchall()
    conn.close()
    
    tasks = []
    for row in rows:
        task = dict(row)
        for json_field in ["steps", "risk_details", "metrics", "agent_outputs", "events"]:
            if task.get(json_field):
                try:
                    task[json_field] = json.loads(task[json_field])
                except Exception:
                    task[json_field] = [] if json_field in ["steps", "events"] else {}
            else:
                task[json_field] = [] if json_field in ["steps", "events"] else {}
        tasks.append(task)
    return tasks

def get_user_by_email(email: str) -> dict | None:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def create_user(name: str, email: str, password_hash: str, project_name: str, role: str) -> dict:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO users (name, email, password_hash, project_name, role, is_active) VALUES (?, ?, ?, ?, ?, 1)",
        (name, email, password_hash, project_name, role)
    )
    conn.commit()
    user_id = cursor.lastrowid
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row)

def get_all_users() -> list[dict]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, project_name, role, is_active FROM users WHERE role = 'pm'")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def update_user_status(email: str, is_active: bool) -> bool:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_active = ? WHERE email = ? AND role = 'pm'", (1 if is_active else 0, email))
    conn.commit()
    updated = cursor.rowcount > 0
    conn.close()
    return updated

