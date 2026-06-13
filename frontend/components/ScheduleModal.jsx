import { useState } from "react";

export default function ScheduleModal({ project, isOpen, onClose }) {
  const [frequency, setFrequency] = useState("Weekly");
  const [emails, setEmails] = useState("");
  const [scheduled, setScheduled] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setScheduled(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div 
        className="w-full max-w-md bg-navy-900 border border-navy-700/60 rounded-2xl shadow-2xl overflow-hidden"
        style={{ animation: "scaleUp 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
      >
        {/* Header */}
        <div className="p-5 border-b border-navy-700/50 flex items-center justify-between bg-navy-850">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-1.5">
              📅 Schedule Delivery Audit
            </h3>
            <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Automate agent runs and stakeholder reporting</p>
          </div>
          <button 
            onClick={() => {
              onClose();
              setScheduled(false);
            }}
            className="text-gray-500 hover:text-white transition-colors h-7 w-7 rounded-lg border border-navy-700 flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {scheduled ? (
            <div className="py-6 text-center space-y-4 animate-scaleUp">
              <span className="text-4xl block">🎉</span>
              <h4 className="text-sm font-bold text-white">Audit Pipeline Scheduled!</h4>
              <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3.5 leading-relaxed font-semibold max-w-sm mx-auto">
                Scheduled — DelivAI will auto-generate this report every Monday at 8 AM IST and notify all recipients.
              </p>
              <button
                onClick={() => {
                  onClose();
                  setScheduled(false);
                }}
                className="px-5 py-2.5 bg-navy-800 border border-navy-700 hover:border-navy-600 text-xs font-bold text-gray-300 rounded-xl transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Audit Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["Daily", "Weekly", "Before Calls"].map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setFrequency(freq)}
                      className={`py-2 text-xs font-bold border rounded-lg transition-all ${
                        frequency === freq
                          ? "bg-emerald-600/15 border-emerald-500/40 text-emerald-400"
                          : "bg-navy-950/40 border-navy-850 text-gray-400 hover:border-navy-700"
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Email Recipients
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. client@company.com, leads@delivai.com"
                  value={emails}
                  onChange={(e) => setEmails(e.target.value)}
                  className="w-full rounded-lg bg-navy-950 border border-navy-700/60 px-3 py-2 text-xs text-gray-200 outline-none focus:border-emerald-500"
                />
                <p className="text-[9px] text-gray-500 mt-1 font-semibold">Separate multiple email addresses with commas.</p>
              </div>

              <div className="border-t border-navy-800/60 pt-4 flex justify-end gap-3 text-xs">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-navy-800 border border-navy-700 hover:border-navy-600 rounded-lg font-bold text-gray-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition-colors shadow-lg shadow-emerald-600/10 cursor-pointer"
                >
                  Confirm Schedule
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes scaleUp {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
