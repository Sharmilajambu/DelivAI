import { useEffect } from "react";
import { useRouter } from "next/router";

export default function Index() {
  const router = useRouter();

  useEffect(() => {
    const auth = localStorage.getItem("delivai_auth") === "true";
    const userStr = localStorage.getItem("delivai_user");
    let user = null;
    if (userStr) {
      try {
        user = JSON.parse(userStr);
      } catch (e) {
        console.error(e);
      }
    }

    if (auth && user) {
      if (user.role === "admin") {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/dashboard");
      }
    } else {
      router.replace("/login");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4 text-gray-400 font-sans">
      <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
      <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">Redirecting...</p>
    </div>
  );
}
