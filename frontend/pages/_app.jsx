import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import "../styles/globals.css";

export default function App({ Component, pageProps }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 1. Global Fetch Interceptor to inject JWT Bearer Token
    const originalFetch = window.fetch;
    window.fetch = async function (url, options = {}) {
      const jwt = localStorage.getItem("delivai_jwt");
      const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://https://delivai-backend.onrender.com";
      
      // Check if URL targets our backend
      const isBackendUrl = typeof url === "string" && (
        url.startsWith("/") || 
        url.startsWith("http://127.0.0.1:8000") || 
        url.startsWith("http://https://delivai-backend.onrender.com") || 
        url.startsWith(apiBaseUrl)
      );

      if (jwt && isBackendUrl) {
        options.headers = {
          ...options.headers,
          Authorization: `Bearer ${jwt}`,
        };
      }
      return originalFetch(url, options);
    };
  }, []);

  useEffect(() => {
    // 2. Client-side Route Guard
    const handleRouteGuard = () => {
      const path = router.pathname;
      const auth = localStorage.getItem("delivai_auth") === "true";
      const userStr = localStorage.getItem("delivai_user");
      let user = null;
      if (userStr) {
        try {
          user = JSON.parse(userStr);
        } catch (e) {
          console.error("Failed to parse user session", e);
        }
      }

      if (!auth || !user) {
        // Unauthenticated access
        if (path.startsWith("/admin") && path !== "/admin/login") {
          router.replace("/admin/login");
        } else if (!path.startsWith("/admin") && path !== "/login" && path !== "/admin/login" && path !== "/") {
          router.replace("/login");
        } else {
          setIsLoading(false);
        }
      } else {
        // Authenticated access
        if (user.role === "admin") {
          if (!path.startsWith("/admin") || path === "/admin/login") {
            router.replace("/admin/dashboard");
          } else {
            setIsLoading(false);
          }
        } else if (user.role === "pm") {
          if (path.startsWith("/admin") || path === "/login" || path === "/") {
            router.replace("/dashboard");
          } else {
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
      }
    };

    handleRouteGuard();
    
    // Subscribe to router path changes to re-evaluate guard
    router.events.on("routeChangeComplete", handleRouteGuard);
    return () => {
      router.events.off("routeChangeComplete", handleRouteGuard);
    };
  }, [router.pathname, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4 text-gray-400 font-sans">
        <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">Verifying session...</p>
      </div>
    );
  }

  return <Component {...pageProps} />;
}
