import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function RoleGuard({ children, allowedRoles }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const auth = localStorage.getItem("delivai_auth");
    const storedUser = localStorage.getItem("delivai_user");
    
    if (auth !== "true" || !storedUser) {
      router.push("/");
      return;
    }

    try {
      const user = JSON.parse(storedUser);
      if (allowedRoles && !allowedRoles.includes(user.role)) {
        setAuthorized(false);
      } else {
        setAuthorized(true);
      }
    } catch (e) {
      router.push("/");
    }
  }, [allowedRoles, router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center text-center p-6 text-gray-300 font-sans">
        <div className="w-20 h-20 rounded-full bg-red-950/40 border border-red-500/30 flex items-center justify-center text-4xl mb-6 shadow-lg shadow-red-950/20">🔒</div>
        <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-sm text-gray-500 max-w-sm mb-6">
          Your account role does not have authorization to view this resource. Please contact your administrator.
        </p>
        <button
          onClick={() => router.push("/")}
          className="px-5 py-2.5 rounded-xl bg-navy-800 border border-navy-700 hover:border-emerald-500/30 text-emerald-400 font-bold transition-all text-xs cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return children;
}
