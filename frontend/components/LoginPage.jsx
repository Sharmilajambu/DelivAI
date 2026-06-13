
import { useState, useEffect } from "react";
import { useRouter } from "next/router";

export default function LoginPage({ isAdmin }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => { setTimeout(() => setMounted(true), 60); }, []);

  const triggerShake = () => { setShake(true); setTimeout(() => setShake(false), 500); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please fill in all fields."); triggerShake(); return;
    }
    setLoading(true); setError("");
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        const expectedRole = isAdmin ? "admin" : "pm";
        if (data.user.role !== expectedRole) {
          setError(isAdmin ? "Access Denied: Not an admin account" : "Access Denied: PM role required");
          triggerShake();
          return;
        }
        localStorage.setItem("delivai_jwt", data.token);
        localStorage.setItem("delivai_auth", "true");
        localStorage.setItem("delivai_user", JSON.stringify(data.user));
        
        if (isAdmin) {
          router.push("/admin/dashboard");
        } else {
          router.push("/dashboard");
        }
      } else {
        setError(data.detail || "Invalid credentials. Try again."); triggerShake();
      }
    } catch (err) {
      setLoading(false);
      setError("Server connection failed. Try again."); triggerShake();
    }
  };

  const CAP_BLUE = "#0070AD";
  const CAP_DARK = "#001A3B";
  const CAP_MID  = "#1a4a7a";

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    border: "1.5px solid #d1d9e0",
    borderRadius: 6,
    padding: "11px 14px",
    fontSize: 14,
    color: CAP_DARK,
    background: "#fff",
    fontFamily: "inherit",
    outline: "none",
    transition: "border-color 0.2s, box-shadow 0.2s",
    opacity: loading ? 0.6 : 1,
  };

  const labelStyle = {
    display: "block",
    fontSize: 11,
    fontWeight: 700,
    color: "#4a5568",
    marginBottom: 5,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
  };

  const onFocus = (e) => { e.target.style.borderColor = CAP_BLUE; e.target.style.boxShadow = "0 0 0 3px rgba(0,112,173,0.14)"; };
  const onBlur  = (e) => { e.target.style.borderColor = "#d1d9e0"; e.target.style.boxShadow = "none"; };

  const stats = [
    { num: "6", label: "AI Agents" },
    { num: "30s", label: "Report Time" },
    { num: "100%", label: "Azure Native" },
    { num: "GPT-4o", label: "LLM Backbone" },
  ];

  const demoAccounts = [
    { creds: "admin / Admin@123",     role: "Super Admin",    color: "#c084fc" },
    { creds: "dm / DM@123",           role: "Delivery Mgr",   color: "#60a5fa" },
    { creds: "tl / TL@123",           role: "Tech Lead",      color: "#fbbf24" },
    { creds: "pm / PM@123",           role: "PM",             color: CAP_BLUE  },
    { creds: "client / Client@123",   role: "Client",         color: "#94a3b8" },
  ];

  const EyeIcon = ({ open }) => open ? (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  ) : (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
    </svg>
  );

  return (
    <div style={{ minHeight: "100vh", width: "100vw", display: "flex", fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif", overflow: "hidden", background: "#f7f9fc" }}>

      {/* ══════════════════════════════════
          LEFT PANEL — Capgemini brand side
          ══════════════════════════════════ */}
      <div style={{
        width: "52%",
        minWidth: 480,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        backgroundImage: `url('/pic.jpeg')`,
        backgroundSize: "cover",
        backgroundPosition: "center 30%",
        backgroundRepeat: "no-repeat",
        backgroundColor: CAP_DARK,
      }}>

        {/* Overlay */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(160deg, rgba(0,26,59,0.42) 0%, rgba(0,26,59,0.52) 45%, rgba(0,26,59,0.70) 100%)",
        }} />

        {/* Blue top accent bar */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: CAP_BLUE, zIndex: 5 }} />

        {/* Content */}
        <div style={{ position: "relative", zIndex: 10, display: "flex", flexDirection: "column", height: "100%", padding: "40px 52px" }}>

          {/* Logo */}
          <div style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(-12px)",
            transition: "opacity 0.5s, transform 0.5s",
          }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <svg width="160" height="40" viewBox="0 0 160 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 28C6 28 3 24 3 18C3 12 10 5 10 5C10 5 17 12 17 18C17 24 14 28 10 28Z" fill="#0070AD" />
                <path d="M10 16C8.5 16 7.5 15 7.5 13.5C7.5 12 8.5 11 10 11C11.5 11 12.5 12 12.5 13.5C12.5 15 11.5 16 10 16Z" fill="#3b82f6" />
                <text x="26" y="26" fontFamily="inherit" fontSize="18" fontWeight="900" fill="#FFFFFF" letterSpacing="-0.5px">
                  cap<tspan fill="#0070AD">gemini</tspan>
                </text>
              </svg>
            </div>
          </div>

          {/* Middle content */}
          <div style={{
            flex: 1, display: "flex", flexDirection: "column", justifyContent: "center",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(24px)",
            transition: "opacity 0.7s 0.15s, transform 0.7s 0.15s",
          }}>
            {/* Badge */}
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              background: "rgba(0,112,173,0.2)", border: "1px solid rgba(0,112,173,0.4)",
              borderRadius: 24, padding: "5px 14px", marginBottom: 24, width: "fit-content",
            }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", animation: "pulse 2s infinite" }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: "#7dd3fc", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                Exceller AgentifAI Buildathon 2026
              </span>
            </div>

            <div style={{ marginBottom: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.5)", letterSpacing: "0.2em", textTransform: "uppercase" }}>
                Welcome back to
              </span>
            </div>
            <h1 style={{
              fontSize: "clamp(4rem, 6vw, 7rem)",
              fontWeight: 900, color: "#fff", margin: "0 0 8px 0",
              lineHeight: 0.9, letterSpacing: "-4px",
            }}>
              Deliv<span style={{ color: CAP_BLUE }}>AI</span>
            </h1>
            <p style={{ fontSize: 16, color: "rgba(255,255,255,0.75)", margin: "16px 0 0 0", lineHeight: 1.6, maxWidth: 400, fontWeight: 400 }}>
              Your agentic delivery intelligence platform. Sign in to access live reports, risk analysis, and your 6-agent pipeline.
            </p>

            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 28 }}>
              <div style={{ width: 44, height: 2, background: CAP_BLUE, borderRadius: 2 }} />
              <span style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", fontWeight: 500 }}>
                Powered by Azure OpenAI · LangGraph · FastAPI
              </span>
            </div>

            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginTop: 36 }}>
              {stats.map((s, i) => (
                <div key={i} style={{
                  background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 12, padding: "14px 10px", textAlign: "center",
                  backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)",
                }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{s.num}</div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", marginTop: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Agent pipeline */}
            <div style={{ marginTop: 32 }}>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "0 0 10px 0", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>
                6-Agent Pipeline
              </p>
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                {["Supervisor", "Jira", "ServiceNow", "Email", "Risk Engine", "Report Gen"].map((a, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{
                      background: i === 0 ? "rgba(0,112,173,0.4)" : "rgba(255,255,255,0.08)",
                      border: `1px solid ${i === 0 ? "rgba(0,112,173,0.7)" : "rgba(255,255,255,0.18)"}`,
                      borderRadius: 6, padding: "5px 10px",
                      fontSize: 10.5, color: i === 0 ? "#7dd3fc" : "rgba(255,255,255,0.65)",
                      fontWeight: 600, whiteSpace: "nowrap",
                    }}>{a}</div>
                    {i < 5 && <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 12 }}>→</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{
            opacity: mounted ? 1 : 0, transition: "opacity 0.8s 0.6s",
            paddingTop: 20, borderTop: "1px solid rgba(255,255,255,0.1)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>© 2026 Capgemini SE · All rights reserved</span>
            <div style={{ display: "flex", gap: 16 }}>
              {["Privacy", "Terms", "Security"].map(l => (
                <span key={l} style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", cursor: "pointer" }}
                  onMouseEnter={e => e.target.style.color = "#7dd3fc"}
                  onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.35)"}>
                  {l}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════
          RIGHT PANEL — Login form
          ══════════════════════════════════ */}
      <div style={{
        flex: 1, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        background: "#ffffff", padding: "32px 40px",
        overflowY: "auto", position: "relative",
      }}>

        {/* Blue top bar */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: CAP_BLUE }} />

        <div
          className={shake ? "shake" : ""}
          style={{
            width: "100%", maxWidth: 400,
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s 0.2s, transform 0.6s 0.2s",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", paddingBottom: "24px" }}>
            <div style={{
              height: 48,
              width: 48,
              borderRadius: 14,
              background: "rgba(255, 255, 255, 0.05)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1.5px solid rgba(0, 112, 173, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 900,
              color: "#fff",
              boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
              backgroundImage: "linear-gradient(135deg, #10b981, #0070AD)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              D
            </div>
          </div>
          {/* Header */}
          <div style={{ marginBottom: 32 }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "#e8f4fb", borderRadius: 20, padding: "4px 12px", marginBottom: 14,
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: CAP_BLUE }} />
              <span style={{ fontSize: 11, color: CAP_BLUE, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                {isAdmin ? "Admin Console" : "Enterprise Suite"}
              </span>
            </div>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: CAP_DARK, margin: "0 0 6px 0", letterSpacing: -0.5 }}>
              {isAdmin ? "Admin Sign In" : "Sign in"}
            </h2>
            <p style={{ fontSize: 13.5, color: "#718096", margin: 0, lineHeight: 1.5 }}>
              {isAdmin 
                ? "Manage DelivAI Project Manager accounts." 
                : "Access the DelivAI platform. Your delivery intelligence awaits."}
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Email */}
            <div>
              <label style={labelStyle}>Email Address</label>
              <div style={{ position: "relative" }}>
                <input
                  type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@capgemini.com" disabled={loading}
                  style={inputStyle}
                  onFocus={onFocus} onBlur={onBlur}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={labelStyle}>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password" disabled={loading}
                  style={{ ...inputStyle, paddingRight: 40 }}
                  onFocus={onFocus} onBlur={onBlur}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#a0aec0", padding: 2, display: "flex" }}
                  onMouseEnter={e => e.currentTarget.style.color = CAP_BLUE}
                  onMouseLeave={e => e.currentTarget.style.color = "#a0aec0"}>
                  <EyeIcon open={showPassword} />
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: "#fff5f5", border: "1.5px solid #fed7d7",
                borderRadius: 8, padding: "10px 14px",
                fontSize: 13, color: "#c53030", fontWeight: 600,
                display: "flex", alignItems: "center", gap: 8,
              }}>
                <span>⚠</span> {error}
              </div>
            )}

            {/* Submit */}
            <button type="submit" disabled={loading}
              style={{
                marginTop: 4, width: "100%",
                background: loading ? "#a0aec0" : CAP_BLUE,
                color: "#fff", border: "none", borderRadius: 8,
                padding: "14px 16px", fontSize: 14.5, fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                fontFamily: "inherit", transition: "background 0.2s, transform 0.15s, box-shadow 0.2s",
                boxShadow: loading ? "none" : "0 4px 18px rgba(0,112,173,0.35)",
              }}
              onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = CAP_MID; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,112,173,0.4)"; }}}
              onMouseLeave={e => { if (!loading) { e.currentTarget.style.background = CAP_BLUE; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 18px rgba(0,112,173,0.35)"; }}}>
              {loading ? (
                <>
                  <div style={{ width: 16, height: 16, border: "2.5px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                  Signing in…
                </>
              ) : (
                <>{isAdmin ? "Access Admin Console" : "Access Delivery Dashboard"} <span style={{ fontSize: 17 }}>→</span></>
              )}
            </button>

            {/* Trust badges */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}>
              {["🔒 Enterprise SSO ready", "🛡 Azure-hosted", "✓ GDPR compliant"].map(t => (
                <span key={t} style={{ fontSize: 10.5, color: "#a0aec0", fontWeight: 600 }}>{t}</span>
              ))}
            </div>
          </form>

          {/* Admin seeded info warning if in Admin Page */}
          {isAdmin && (
            <div style={{ marginTop: 20, padding: 12, background: "rgba(0,112,173,0.06)", border: "1.5px dashed " + CAP_BLUE, borderRadius: 8, fontSize: 11.5, color: CAP_MID, textAlign: "center", fontWeight: 500 }}>
              ℹ️ Use pre-seeded Admin credentials configured in `.env` to log in.
            </div>
          )}

          <p style={{ textAlign: "center", fontSize: 11, color: "#cbd5e0", marginTop: 24, marginBottom: 0, lineHeight: 1.6 }}>
            By signing in you agree to Capgemini's{" "}
            <span style={{ color: CAP_BLUE, cursor: "pointer" }}>Terms of Service</span> and{" "}
            <span style={{ color: CAP_BLUE, cursor: "pointer" }}>Privacy Policy</span>.
          </p>
        </div>
      </div>

      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-6px)} 40%,80%{transform:translateX(6px)} }
        .shake { animation: shake 0.4s ease-in-out; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.85)} }
        input::placeholder { color: #b0bac6; }
        input:-webkit-autofill {
          -webkit-box-shadow: 0 0 0 1000px #fff inset !important;
          -webkit-text-fill-color: #001A3B !important;
        }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}