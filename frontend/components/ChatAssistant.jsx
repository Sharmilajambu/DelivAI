import { useState, useRef, useEffect } from "react";
import { API_BASE } from "../lib/api";

export default function ChatAssistant({ taskId, goal }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Fetch chat history on mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`${API_BASE}/report/${taskId}/chat`);
        if (res.ok) {
          const data = await res.json();
          if (data.messages && data.messages.length > 0) {
            setMessages(data.messages);
          } else {
            // Default message if history is empty
            setMessages([
              {
                role: "assistant",
                content: `Hello! I'm your DelivAI Project Delivery Assistant. I've analyzed your goal: "${goal}". Ask me anything about the sprint metrics, risks, open incidents, or mitigation options!`,
              },
            ]);
          }
        }
      } catch (err) {
        console.error("Failed to load chat history:", err);
      }
    };
    if (taskId) {
      fetchHistory();
    }
  }, [taskId, goal]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/report/${taskId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });
      if (!res.ok) throw new Error("Failed to get response");
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response, citations: data.citations },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I encountered an error. Please verify your GROQ_API_KEY and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-navy-600 bg-navy-800/50 flex flex-col h-[480px] w-full">
      <div className="p-4 border-b border-navy-600 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            AI Delivery Assistant
          </h3>
          <p className="text-[10px] text-gray-500">Connected to active run context</p>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-emerald-600 text-white rounded-tr-none"
                  : "bg-navy-900 border border-navy-600 text-gray-200 rounded-tl-none"
              }`}
            >
              <div>{m.content}</div>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2 pt-2 border-t border-navy-700/60">
                  <span className="text-[8px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Sources Citations:</span>
                  <div className="flex flex-wrap gap-1">
                    {m.citations.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 rounded bg-navy-950 border border-navy-800 text-[8px] text-emerald-400 hover:text-white transition-colors cursor-help"
                        title={c.content}
                      >
                        {c.source}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-navy-900 border border-navy-600 text-gray-400 rounded-xl rounded-tl-none px-3.5 py-2.5 text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-500 animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-gray-500 animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-gray-500 animate-bounce [animation-delay:0.4s]"></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-navy-600 flex gap-2 bg-navy-900/30">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about this report..."
          className="flex-1 rounded-lg bg-navy-900 border border-navy-600 px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-gray-600"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50 text-xs transition-colors shrink-0"
        >
          Send
        </button>
      </form>
    </div>
  );
}
