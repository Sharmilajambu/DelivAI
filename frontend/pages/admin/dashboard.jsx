import { useState, useEffect } from "react";
import Layout from "../../components/Layout";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  
  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [projectName, setProjectName] = useState("BFSI");

  const fetchUsers = async () => {
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      const res = await fetch(`${API_BASE}/admin/users`);
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        setError(data.detail || "Failed to load PM accounts");
      }
    } catch (err) {
      setError("Failed to connect to backend server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    if (!name.trim() || !email.trim() || !password.trim()) {
      setFormError("All fields are required");
      return;
    }

    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      const res = await fetch(`${API_BASE}/admin/create-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, project_name: projectName }),
      });
      const data = await res.json();
      if (res.ok) {
        setFormSuccess("PM account created successfully!");
        setName("");
        setEmail("");
        setPassword("");
        fetchUsers();
      } else {
        setFormError(data.detail || "Failed to create account");
      }
    } catch (err) {
      setFormError("Server error. Try again later.");
    }
  };

  const handleToggleStatus = async (userEmail) => {
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      const res = await fetch(`${API_BASE}/admin/deactivate-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => prev.map(u => u.email === userEmail ? { ...u, is_active: data.is_active } : u));
      } else {
        alert(data.detail || "Failed to update status");
      }
    } catch (err) {
      alert("Failed to connect to server");
    }
  };

  return (
    <Layout sessionStats={{ runs: 0 }}>
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">Admin Console</h2>
          <p className="text-xs text-gray-500 font-semibold mt-1">Manage Capgemini Project Manager accounts and access permissions</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create User Form */}
          <div className="bg-navy-850 rounded-xl border border-navy-700/50 p-6 space-y-6 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Create PM Account</h3>
              <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Register a new Project Manager with assigned engagement</p>
            </div>
            
            {formError && (
              <div className="bg-red-950/40 border border-red-500/30 rounded-lg p-3 text-xs text-red-400 font-semibold animate-pulse">
                ⚠️ {formError}
              </div>
            )}
            {formSuccess && (
              <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-lg p-3 text-xs text-emerald-400 font-semibold">
                ✓ {formSuccess}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3.5 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john.doe@capgemini.com"
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3.5 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create secure password"
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3.5 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500 transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Assigned Engagement</label>
                <select
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-navy-900 border border-navy-700 rounded-lg px-3.5 py-2.5 text-xs text-gray-200 outline-none focus:border-emerald-500 transition-all"
                >
                  <option value="BFSI">BFSI Engagement</option>
                  <option value="Healthcare">Healthcare Engagement</option>
                  <option value="Retail">Retail Engagement</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs cursor-pointer shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all"
              >
                Create Account
              </button>
            </form>
          </div>

          {/* Users List Table */}
          <div className="lg:col-span-2 bg-navy-850 rounded-xl border border-navy-700/50 p-6 space-y-6 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Project Manager Accounts</h3>
              <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Active list of all PM access credentials and account statuses</p>
            </div>

            {error && (
              <div className="bg-red-950/40 border border-red-500/30 rounded-lg p-3 text-xs text-red-400 font-semibold">
                ⚠️ {error}
              </div>
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
                <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Loading accounts...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-20 border border-dashed border-navy-700/50 rounded-xl bg-navy-950/20">
                <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">No PM accounts registered</p>
                <p className="text-[11px] text-gray-500 mt-1">Use the form on the left to add your first Project Manager</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-navy-800 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                      <th className="pb-3 font-semibold">Name</th>
                      <th className="pb-3 font-semibold">Email</th>
                      <th className="pb-3 font-semibold">Engagement</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800/40">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-navy-800/10 transition-colors">
                        <td className="py-3.5 font-bold text-white">{u.name}</td>
                        <td className="py-3.5 text-gray-300 font-medium">{u.email}</td>
                        <td className="py-3.5 text-gray-400 font-bold">{u.project_name}</td>
                        <td className="py-3.5">
                          <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                            u.is_active 
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/20' 
                              : 'bg-red-950/40 text-red-400 border-red-500/20'
                          }`}>
                            {u.is_active ? "ACTIVE" : "DEACTIVATED"}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            onClick={() => handleToggleStatus(u.email)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                              u.is_active 
                                ? 'bg-red-950/20 text-red-400 border-red-500/30 hover:bg-red-500 hover:text-white' 
                                : 'bg-emerald-950/20 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500 hover:text-white'
                            }`}
                          >
                            {u.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
