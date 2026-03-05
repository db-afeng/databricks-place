import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/")({
  component: () => <SubmitPage />,
});

function SubmitPage() {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissions, setSubmissions] = useState<
    { id: number; prompt_text: string; status: string; is_malicious: boolean }[]
  >([]);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error" | "warning";
  } | null>(null);

  function showToast(msg: string, type: "success" | "error" | "warning") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function submit() {
    const trimmed = text.trim();
    if (!trimmed) return showToast("Please enter a prompt", "warning");
    if (trimmed.length > 2000) return showToast("Prompt too long", "error");

    setSubmitting(true);
    try {
      const res = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt_text: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.detail || "Submission failed", "error");
        return;
      }
      if (data.is_malicious) {
        showToast("Prompt was flagged by safety filter", "warning");
      } else {
        showToast("Prompt submitted! It will be included in the next iteration.", "success");
      }
      setSubmissions((prev) => [data, ...prev]);
      setText("");
    } catch {
      showToast("Network error. Try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center p-6">
      <div className="w-full max-w-xl">
        <h1 className="text-5xl font-black text-center bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent mb-1">
          Databricks Place
        </h1>
        <p className="text-center text-muted-foreground mb-8 text-lg">
          Submit a prompt to shape the app. Every idea counts.
        </p>

        <div className="border rounded-xl p-5 bg-card mb-6">
          <textarea
            className="w-full min-h-[120px] bg-background border rounded-lg p-4 text-foreground resize-y focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="What should the app do? Be creative..."
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
          />
          <p className={`text-right text-sm mt-1 ${text.length > 2000 ? "text-destructive" : "text-muted-foreground"}`}>
            {text.length} / 2000
          </p>
          <button
            className="w-full mt-3 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-lg transition disabled:opacity-50"
            disabled={submitting}
            onClick={submit}
          >
            {submitting ? "Submitting..." : "Submit Prompt"}
          </button>
        </div>

        {submissions.length > 0 && (
          <div className="border rounded-xl p-5 bg-card">
            <h3 className="text-sm uppercase tracking-wider text-muted-foreground mb-3">
              Your Recent Submissions
            </h3>
            {submissions.slice(0, 5).map((s) => (
              <div key={s.id} className="flex justify-between items-start gap-3 p-3 bg-background rounded-md mb-2">
                <span className="flex-1 break-words">{s.prompt_text}</span>
                <span className={`text-xs px-2 py-0.5 rounded font-semibold shrink-0 ${s.is_malicious ? "bg-red-900/40 text-red-400" : "bg-green-900/40 text-green-400"}`}>
                  {s.is_malicious ? "filtered" : s.status}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className="text-center mt-6 text-muted-foreground">
          <a href="/dashboard" className="text-red-500 hover:underline">
            View Live Dashboard &rarr;
          </a>
        </p>
      </div>

      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-lg font-medium z-50 animate-in fade-in slide-in-from-bottom-4 ${
            toast.type === "success" ? "bg-green-500 text-black" : toast.type === "error" ? "bg-red-500 text-white" : "bg-orange-500 text-black"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
