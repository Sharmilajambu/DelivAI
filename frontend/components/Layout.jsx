import Link from "next/link";
import { useRouter } from "next/router";
import { useState, useEffect, useRef } from "react";
import AnalyticsHeader from "./AnalyticsHeader";
import AlertDrawer from "./AlertDrawer";

const ROLE_BADGE_CONFIG = {
  admin: { label: "Admin", className: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
  pm: { label: "Project Manager", className: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
};

export default function Layout({ children, isLive = false, sessionStats }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const cached = localStorage.getItem("delivai_user");
    if (cached) {
      try {
        setUser(JSON.parse(cached));
      } catch (e) {
        console.error(e);
      }
    }

    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadAlerts = () => {
    if (!user) return;
    const projectsToLoad = user.assignedProjects || ["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"];
    let aggregated = [];
    projectsToLoad.forEach(proj => {
      try {
        const list = JSON.parse(localStorage.getItem(`delivai_alerts_${proj}`)) || [];
        const tagged = list.map(a => ({ ...a, project: proj }));
        aggregated.push(...tagged);
      } catch (e) {}
    });
    aggregated.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    setAlerts(aggregated);
  };

  useEffect(() => {
    if (user) {
      loadAlerts();
      const interval = setInterval(loadAlerts, 4000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleMarkAllRead = () => {
    if (!user) return;
    const projects = user.assignedProjects || ["BFSI", "Healthcare", "Retail", "Manufacturing", "Telecom"];
    projects.forEach(proj => {
      try {
        const list = JSON.parse(localStorage.getItem(`delivai_alerts_${proj}`)) || [];
        const updated = list.map(a => ({ ...a, read: true }));
        localStorage.setItem(`delivai_alerts_${proj}`, JSON.stringify(updated));
      } catch (e) {}
    });
    setAlerts(prev => prev.map(a => ({ ...a, read: true })));
  };

  return (
    <div className="min-h-screen bg-navy-900 text-gray-100 antialiased selection:bg-emerald-500/30">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/15 via-navy-950 to-navy-900 pointer-events-none" />
      <header className="relative border-b border-navy-700/50 bg-navy-800/40 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Link href={user?.role === "admin" ? "/admin/dashboard" : "/dashboard"} className="flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center font-black text-transparent bg-clip-text bg-gradient-to-tr from-emerald-400 to-teal-200 text-lg shadow-lg shadow-emerald-500/10 group-hover:border-emerald-500/30 group-hover:shadow-emerald-500/20 transition-all duration-300">
              D
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-0.5">
                Deliv<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 drop-shadow-[0_0_12px_rgba(16,185,129,0.35)]">AI</span>
              </h1>
              <p className="text-[10px] text-gray-500 font-medium">Multi-Agent Delivery Risk Intelligence</p>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {(user?.role === "admin"
              ? [{ href: "/admin/dashboard", label: "Admin Console", icon: "🛠" }]
              : [
                  { href: "/dashboard", label: "Dashboard", icon: "⬡" },
                  { href: "/history", label: "Run History", icon: "🕐" },
                  { href: "/analytics", label: "Analytics", icon: "📈" },
                ]
            ).map((item) => {
              const active = router.pathname === item.href || (item.href !== "/" && router.pathname.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}
                  className={`text-sm px-4 py-2 rounded-lg font-medium transition-all ${active ? "bg-emerald-600/15 text-emerald-400 border border-emerald-500/25" : "text-gray-400 hover:text-gray-200 hover:bg-navy-700/50"}`}>
                  {item.icon} {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-4">
            {!isAdmin && sessionStats?.runs > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-semibold"
                style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.2)", color: "var(--accent-blue)" }}>
                {sessionStats.runs} <span style={{ color: "#475569", fontWeight: 400 }}>runs</span>
              </div>
            )}
            {!isAdmin && (
              <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full border bg-navy-800/60 border-navy-700/50">
                <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "pulse-dot pulse-dot-green" : "bg-gray-600"}`} />
                <span className="text-xs font-semibold" style={{ color: isLive ? "var(--accent-green)" : "#475569" }}>{isLive ? "LIVE" : "IDLE"}</span>
              </div>
            )}

            {/* Notification Bell */}
            {!isAdmin && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAlertsDrawerOpen(true)}
                  className="flex items-center justify-center h-10 w-10 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 hover:border-emerald-500/30 transition-all text-gray-400 hover:text-white cursor-pointer relative"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
                  </svg>
                  {alerts.filter(a => !a.read).length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-red-600 text-white font-extrabold text-[10px] flex items-center justify-center animate-pulse shadow-md border border-navy-900">
                      {alerts.filter(a => !a.read).length}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 hover:border-emerald-500/30 transition-all text-gray-200 text-sm font-semibold focus:outline-none cursor-pointer"
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-navy-950 font-bold text-sm shadow-md">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <span>Profile</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${profileDropdownOpen ? "rotate-180" : ""}`}
                >
                  <path
                    fillRule="evenodd"
                    d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2.5 w-64 rounded-xl border border-navy-700 bg-navy-800 p-4 shadow-xl z-50 animate-fadeIn backdrop-blur-xl">
                  <div className="flex items-center gap-3 border-b border-navy-700/50 pb-3 mb-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-navy-950 font-extrabold text-base shadow-inner">
                      {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-sm font-bold text-white truncate">{user?.name || "User"}</p>
                      <p className="text-xs text-gray-400 truncate">@{user?.username || "username"}</p>
                      {user?.email && <p className="text-[11px] text-gray-500 truncate mt-0.5">{user.email}</p>}
                    </div>
                  </div>

                  <div className="space-y-1 mb-3">
                    <div className="px-2 py-1.5 rounded-lg text-xs text-gray-400 flex items-center justify-between">
                      <span>Role</span>
                      <span className={`font-semibold px-2.5 py-0.5 rounded border ${ROLE_BADGE_CONFIG[user?.role]?.className || "text-gray-400 bg-gray-500/10 border-gray-500/20"}`}>
                        {ROLE_BADGE_CONFIG[user?.role]?.label || "User"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-navy-700/50 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem("delivai_auth");
                        localStorage.removeItem("delivai_user");
                        localStorage.removeItem("delivai_jwt");
                        window.location.reload();
                      }}
                      className="w-full flex items-center justify-center gap-2 text-sm font-bold px-3 py-2.5 rounded-lg border border-red-500/30 bg-red-950/30 text-red-400 hover:bg-red-900/40 hover:border-red-500/50 transition-colors cursor-pointer"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
                      </svg>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>

            <AnalyticsHeader />
          </div>
        </div>
      </header>
      <main className="relative max-w-7xl mx-auto px-6 py-8">{children}</main>
      <AlertDrawer 
        isOpen={alertsDrawerOpen} 
        onClose={() => setAlertsDrawerOpen(false)} 
        alerts={alerts} 
        onMarkAllRead={handleMarkAllRead} 
      />
    </div>
  );
}
