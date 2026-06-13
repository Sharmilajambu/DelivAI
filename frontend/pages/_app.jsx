import { useEffect, useState } from "react";
import "../styles/globals.css";
import LoginPage from "../components/LoginPage";
import SignupPage from "../components/SignupPage";

export default function App({ Component, pageProps }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState("signup");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const auth = localStorage.getItem("delivai_auth");
    if (auth === "true") {
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);

  const handleLogin = (user) => {
    localStorage.setItem("delivai_auth", "true");
    localStorage.setItem("delivai_user", JSON.stringify(user));
    setIsAuthenticated(true);
    return true;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-navy-950 flex flex-col items-center justify-center gap-4 text-gray-400 font-sans">
        <div className="w-12 h-12 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">Loading DelivAI...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (view === "signup") {
      return (
        <SignupPage
          onSwitchToLogin={(msg) => {
            setSuccessMessage(msg || "");
            setView("login");
          }}
        />
      );
    }
    return (
      <LoginPage
        onLogin={handleLogin}
        onSwitchToSignup={() => {
          setSuccessMessage("");
          setView("signup");
        }}
        successMessage={successMessage}
      />
    );
  }

  return <Component {...pageProps} />;
}
