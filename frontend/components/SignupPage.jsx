import { useState } from "react";
import { addUser, userExists } from "./userStore";

export default function SignupPage({ onSwitchToLogin }) {
  const [form, setForm] = useState({
    firstName: "", lastName: "", username: "", email: "", password: "", confirm: "",
    role: "project_manager",
    assignedProjects: ["BFSI"]
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState("");

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleProjectToggle = (proj) => {
    const current = form.assignedProjects || [];
    if (current.includes(proj)) {
      setForm({ ...form, assignedProjects: current.filter(p => p !== proj) });
    } else {
      setForm({ ...form, assignedProjects: [...current, proj] });
    }
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const getStrength = (pw) => {
    let s = 0;
    if (pw.length >= 6) s++;
    if (pw.length >= 10) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(s, 4);
  };

  const strengthColors = ["#ef4444", "#f97316", "#eab308", "#22c55e"];
  const strength = getStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!form.firstName || !form.lastName || !form.username || !form.email || !form.password || !form.confirm) {
      setError("Please fill in all fields."); triggerShake(); return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters."); triggerShake(); return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match."); triggerShake(); return;
    }
    if (!form.email.includes("@")) {
      setError("Enter a valid email address."); triggerShake(); return;
    }
    if (userExists(form.username)) {
      setError("Username already taken."); triggerShake(); return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));

    addUser({
      username: form.username,
      password: form.password,
      name: `${form.firstName} ${form.lastName}`,
      email: form.email,
      role: form.role,
      assignedProjects: form.assignedProjects
    });

    setLoading(false);
    onSwitchToLogin(`Account created! You can now login as "${form.username}"`);
  };

  const inputStyle = {
    width: "100%",
    background: "rgba(5, 10, 25, 0.6)",
    border: "1px solid rgba(71,85,105,0.7)",
    borderRadius: 12,
    color: "#e2e8f0",
    padding: "14px 18px",
    fontSize: 15,
    outline: "none",
    fontFamily: "inherit",
    boxSizing: "border-box",
    opacity: loading ? 0.5 : 1,
  };

  const labelStyle = {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    color: "#94a3b8",
    marginBottom: 8,
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#0a0f1e",
        position: "relative",
        overflow: "hidden",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 30%, rgba(16,185,129,0.12), transparent 50%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 70% 70%, rgba(59,130,246,0.08), transparent 50%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, opacity: 0.025, pointerEvents: "none", backgroundImage: "linear-gradient(to right, #808080 1px, transparent 1px), linear-gradient(to bottom, #808080 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

      <div style={{ position: "relative", width: "100%", maxWidth: 440, padding: "0 1.5rem" }}>
        <div
          className={shake ? "shake" : ""}
          style={{
            background: "rgba(15, 23, 42, 0.75)",
            border: "1px solid rgba(100,116,139,0.35)",
            borderRadius: 20,
            padding: "2rem",
            backdropFilter: "blur(20px)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(52,211,153,0.3)")}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(100,116,139,0.35)")}
        >
          {/* Logo */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.75rem" }}>
            <div style={{ height: 48, width: 48, borderRadius: 14, background: "linear-gradient(135deg,#059669,#34d399)", display: "flex", alignItems: "center", justifyCenter: "center", fontSize: 22, fontWeight: 900, color: "#0a0f1e", marginBottom: 10 }}>D</div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: "#fff", margin: 0, letterSpacing: -0.5 }}>
              Deliv<span style={{ color: "#34d399" }}>AI</span>
            </h1>
            <p style={{ fontSize: 14, color: "#94a3b8", marginTop: 6, fontWeight: 500 }}>Create your account</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Name row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={labelStyle}>First Name</label>
                <input style={inputStyle} type="text" placeholder="John" value={form.firstName} onChange={update("firstName")} disabled={loading}
                  onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
              </div>
              <div>
                <label style={labelStyle}>Last Name</label>
                <input style={inputStyle} type="text" placeholder="Doe" value={form.lastName} onChange={update("lastName")} disabled={loading}
                  onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
              </div>
            </div>

            {/* Username */}
            <div>
              <label style={labelStyle}>Username</label>
              <input style={inputStyle} type="text" placeholder="Choose a username" value={form.username} onChange={update("username")} disabled={loading}
                onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
            </div>

            {/* Email */}
            <div>
              <label style={labelStyle}>Email</label>
              <input style={inputStyle} type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} disabled={loading}
                onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
            </div>

            {/* Role Selection */}
            <div>
              <label style={labelStyle}>User Role</label>
              <select
                value={form.role}
                onChange={update("role")}
                disabled={loading}
                style={{ ...inputStyle, cursor: "pointer" }}
                onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }}
              >
                <option value="super_admin" style={{ background: "#0a0f1e" }}>Super Admin</option>
                <option value="delivery_manager" style={{ background: "#0a0f1e" }}>Delivery Manager</option>
                <option value="tech_lead" style={{ background: "#0a0f1e" }}>Tech Lead</option>
                <option value="project_manager" style={{ background: "#0a0f1e" }}>Project Manager</option>
                <option value="client" style={{ background: "#0a0f1e" }}>Client (Read-Only)</option>
              </select>
            </div>

            {/* Assigned Projects */}
            <div>
              <label style={labelStyle}>Assigned Projects</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "8px 12px", background: "rgba(5, 10, 25, 0.4)", borderRadius: 12, border: "1px solid rgba(71,85,105,0.7)" }}>
                {["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"].map((proj) => {
                  const isChecked = form.assignedProjects.includes(proj);
                  return (
                    <label key={proj} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#e2e8f0", cursor: "pointer", marginRight: 8 }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleProjectToggle(proj)}
                        disabled={loading}
                        style={{ accentColor: "#10b981", width: 15, height: 15 }}
                      />
                      {proj}
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Password + strength */}
            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: "relative" }}>
                <input style={{ ...inputStyle, paddingRight: "48px" }} type={showPassword ? "text" : "password"} placeholder="Min. 6 characters" value={form.password} onChange={update("password")} disabled={loading}
                  onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "color 0.2s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = "#34d399"}
                  onMouseLeave={(e) => e.currentTarget.style.color = "#64748b"}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                  )}
                </button>
              </div>
              {form.password && (
                <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i < strength ? strengthColors[strength - 1] : "rgba(71,85,105,0.4)", transition: "background 0.3s" }} />
                  ))}
                </div>
              )}
            </div>

            {/* Confirm */}
            <div>
              <label style={labelStyle}>Confirm Password</label>
              <div style={{ position: "relative" }}>
                <input style={{ ...inputStyle, paddingRight: "48px" }} type={showConfirm ? "text" : "password"} placeholder="Repeat password" value={form.confirm} onChange={update("confirm")} disabled={loading}
                  onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "color 0.2s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = "#34d399"}
                  onMouseLeave={(e) => e.currentTarget.style.color = "#64748b"}
                >
                  {showConfirm ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: "rgba(127,29,29,0.25)", border: "1px solid rgba(239,68,68,0.35)", borderRadius: 8, padding: "12px 16px", fontSize: 14, color: "#f87171", textAlign: "center", fontWeight: 500 }}>
                ⚠️ {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              style={{ width: "100%", background: "#059669", color: "#fff", border: "none", borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", opacity: loading ? 0.6 : 1, transition: "background 0.2s" }}
              onMouseEnter={(e) => { if (!loading) e.currentTarget.style.background = "#10b981"; }}
              onMouseLeave={(e) => { if (!loading) e.currentTarget.style.background = "#059669"; }}>
              {loading ? <div style={{ width: 20, height: 20, border: "2px solid rgba(255,255,255,0.2)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} /> : "Create Account"}
            </button>
          </form>

          <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(30,41,59,0.8)", textAlign: "center", fontSize: 13, color: "#94a3b8" }}>
            Already have an account?{" "}
            <button onClick={() => onSwitchToLogin("")} style={{ color: "#34d399", fontWeight: 700, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, textDecoration: "underline" }}>
              Login
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-6px)} 40%,80%{transform:translateX(6px)} }
        .shake { animation: shake 0.4s ease-in-out; }
        @keyframes spin { to { transform: rotate(360deg); } }
        input::placeholder { color: #475569; }
      `}</style>
    </div>
  );
}