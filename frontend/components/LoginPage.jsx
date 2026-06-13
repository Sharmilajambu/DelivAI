import { useState } from "react";
import { findUser } from "./userStore";

export default function LoginPage({ onLogin, onSwitchToSignup, successMessage }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please fill in all fields."); triggerShake(); return;
    }
    setLoading(true); setError("");
    await new Promise((r) => setTimeout(r, 800));
    const user = findUser(username, password);
    setLoading(false);
    if (user) {
      onLogin(user);
    } else {
      setError("Invalid credentials. Try again."); triggerShake();
    }
  };

  const inputStyle = {
    width: "100%", background: "rgba(5,10,25,0.6)", border: "1px solid rgba(71,85,105,0.7)",
    borderRadius: 12, color: "#e2e8f0", padding: "14px 18px", fontSize: 15,
    outline: "none", fontFamily: "inherit", boxSizing: "border-box", opacity: loading ? 0.5 : 1,
  };

  const labelStyle = {
    display: "block", fontSize: 13, fontWeight: 600, color: "#94a3b8",
    marginBottom: 8,
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#0a0f1e", position: "relative", overflow: "hidden", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 30%, rgba(16,185,129,0.12), transparent 50%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 70% 70%, rgba(59,130,246,0.08), transparent 50%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, opacity: 0.025, pointerEvents: "none", backgroundImage: "linear-gradient(to right,#808080 1px,transparent 1px),linear-gradient(to bottom,#808080 1px,transparent 1px)", backgroundSize: "24px 24px" }} />

      <div style={{ position: "relative", width: "100%", maxWidth: 420, padding: "0 1.5rem" }}>
        <div className={shake ? "shake" : ""}
          style={{ background: "rgba(15,23,42,0.75)", border: "1px solid rgba(100,116,139,0.35)", borderRadius: 20, padding: "2rem", backdropFilter: "blur(20px)", boxShadow: "0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)", transition: "border-color 0.3s" }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(52,211,153,0.3)")}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(100,116,139,0.35)")}>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "2rem" }}>
            <div style={{ height: 48, width: 48, borderRadius: 14, background: "linear-gradient(135deg,#059669,#34d399)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 900, color: "#0a0f1e", marginBottom: 10 }}>D</div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: "#fff", margin: 0, letterSpacing: -0.5 }}>Deliv<span style={{ color: "#34d399" }}>AI</span></h1>
            <p style={{ fontSize: 14, color: "#94a3b8", marginTop: 6, fontWeight: 500 }}>Multi-Agent Delivery Risk Intelligence</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {successMessage && (
              <div style={{ background: "rgba(5,150,105,0.15)", border: "1px solid rgba(52,211,153,0.35)", borderRadius: 8, padding: "12px 16px", fontSize: 14, color: "#34d399", textAlign: "center", fontWeight: 500 }}>
                ✅ {successMessage}
              </div>
            )}
            <div>
              <label style={labelStyle}>Username</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter username" disabled={loading} style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = "rgba(52,211,153,0.5)"; e.target.style.boxShadow = "0 0 0 3px rgba(52,211,153,0.12)"; }}
                onBlur={(e) => { e.target.style.borderColor = "rgba(71,85,105,0.7)"; e.target.style.boxShadow = "none"; }} />
            </div>
            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: "relative" }}>
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" disabled={loading} style={{ ...inputStyle, paddingRight: "48px" }}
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
            </div>
            {error && (
              <div style={{ background: "rgba(127,29,29,0.25)", border: "1px solid rgba(239,68,68,0.35)", borderRadius: 8, padding: "12px 16px", fontSize: 14, color: "#f87171", textAlign: "center", fontWeight: 500 }}>⚠️ {error}</div>
            )}
            <button type="submit" disabled={loading}
              style={{ width: "100%", background: "#059669", color: "#fff", border: "none", borderRadius: 12, padding: 16, fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", opacity: loading ? 0.6 : 1 }}
              onMouseEnter={(e) => { if (!loading) e.currentTarget.style.background = "#10b981"; }}
              onMouseLeave={(e) => { if (!loading) e.currentTarget.style.background = "#059669"; }}>
              {loading ? <div style={{ width: 20, height: 20, border: "2px solid rgba(255,255,255,0.2)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} /> : "Access Delivery Dashboard"}
            </button>
          </form>

          <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(30,41,59,0.8)", textAlign: "left" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", tracking: 0.5, marginBottom: 8, textAlign: "center" }}>Demo Test Accounts</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", fontSize: 11, color: "#94a3b8", background: "rgba(5,10,25,0.4)", border: "1px solid rgba(30,41,59,0.8)", borderRadius: 10, padding: "10px 14px", fontFamily: "monospace" }}>
              <div>admin@delivai.com / Admin@123</div>
              <div style={{ color: "#c084fc", fontWeight: 700 }}>Super Admin</div>
              <div>dm@delivai.com / DM@123</div>
              <div style={{ color: "#60a5fa", fontWeight: 700 }}>Delivery Mgr</div>
              <div>tl@delivai.com / TL@123</div>
              <div style={{ color: "#fbbf24", fontWeight: 700 }}>Tech Lead</div>
              <div>pm@delivai.com / PM@123</div>
              <div style={{ color: "#34d399", fontWeight: 700 }}>PM</div>
              <div>client@delivai.com / Client@123</div>
              <div style={{ color: "#94a3b8", fontWeight: 700 }}>Client</div>
            </div>
            <div style={{ marginTop: 12, fontSize: 13, color: "#94a3b8", textAlign: "center" }}>
              No account?{" "}
              <button type="button" onClick={onSwitchToSignup} style={{ color: "#34d399", fontWeight: 700, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, textDecoration: "underline" }}>Sign up</button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
        .shake{animation:shake 0.4s ease-in-out;}
        @keyframes spin{to{transform:rotate(360deg)}}
        input::placeholder{color:#475569;}
      `}</style>
    </div>
  );
}