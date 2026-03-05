import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/dashboard")({
  component: () => <Dashboard />,
});

interface Stats {
  total_prompts: number;
  filtered_prompts: number;
  iterations_completed: number;
  pending_prompts: number;
}

interface Prompt {
  id: number;
  prompt_text: string;
  submitted_at: string;
  status: string;
  is_malicious: boolean;
}

interface MegaPrompt {
  id: number;
  prompt_text: string;
  created_at: string;
  status: string;
}

function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [triggering, setTriggering] = useState(false);
  const [triggerMsg, setTriggerMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [megaPrompt, setMegaPrompt] = useState<MegaPrompt | null>(null);
  const [pollingForResult, setPollingForResult] = useState(false);
  const [copied, setCopied] = useState(false);

  async function refresh() {
    try {
      const [statsRes, promptsRes] = await Promise.all([
        fetch("/api/stats"),
        fetch("/api/prompts?limit=30"),
      ]);
      setStats(await statsRes.json());
      setPrompts(await promptsRes.json());
    } catch (e) {
      console.error("Failed to fetch:", e);
    }
  }

  async function fetchLatestMegaPrompt(): Promise<MegaPrompt | null> {
    try {
      const res = await fetch("/api/mega-prompts/latest");
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch { /* ignore */ }
    return null;
  }

  async function triggerMegaPrompt() {
    setTriggering(true);
    setTriggerMsg(null);
    setMegaPrompt(null);
    setCopied(false);

    const beforeMega = await fetchLatestMegaPrompt();
    const beforeId = beforeMega?.id ?? 0;

    try {
      const res = await fetch("/api/trigger-mega-prompt", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setTriggerMsg({ text: `Job triggered! Waiting for result...`, type: "success" });
        setPollingForResult(true);

        const poll = setInterval(async () => {
          const latest = await fetchLatestMegaPrompt();
          if (latest && latest.id > beforeId) {
            clearInterval(poll);
            setMegaPrompt(latest);
            setPollingForResult(false);
            setTriggerMsg({ text: `Mega-prompt #${latest.id} generated!`, type: "success" });
            refresh();
          }
        }, 3000);

        setTimeout(() => {
          clearInterval(poll);
          setPollingForResult(false);
        }, 300000);
      } else {
        setTriggerMsg({ text: data.detail || "Failed to trigger", type: "error" });
      }
    } catch {
      setTriggerMsg({ text: "Network error", type: "error" });
    } finally {
      setTriggering(false);
    }
  }

  async function copyToClipboard() {
    if (!megaPrompt) return;
    await navigator.clipboard.writeText(megaPrompt.prompt_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-black bg-gradient-to-r from-red-500 to-orange-400 bg-clip-text text-transparent mb-1">
          Live Dashboard
        </h1>
        <p className="text-muted-foreground mb-6">
          Real-time view of all submitted prompts and AI Gateway filtering
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <StatCard label="Pending" value={stats?.pending_prompts} className="text-orange-400" />
          <StatCard label="Filtered" value={stats?.filtered_prompts} className="text-red-400" />
          <StatCard label="Total" value={stats?.total_prompts} className="text-red-500" />
          <StatCard label="Iterations" value={stats?.iterations_completed} className="text-green-400" />
        </div>

        <div className="flex items-center gap-3 mb-6">
          <button
            className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={triggering || (stats?.pending_prompts ?? 0) === 0}
            onClick={triggerMegaPrompt}
          >
            {triggering ? "Triggering..." : "Generate Mega-Prompt"}
          </button>
          {(stats?.pending_prompts ?? 0) === 0 && !triggering && (
            <span className="text-sm text-muted-foreground">No pending prompts to process</span>
          )}
          {triggerMsg && (
            <span className={`text-sm font-medium ${triggerMsg.type === "success" ? "text-green-400" : "text-red-400"}`}>
              {triggerMsg.text}
            </span>
          )}
        </div>

        {pollingForResult && (
          <div className="border rounded-xl bg-card p-6 mb-6 flex items-center gap-3">
            <span className="w-4 h-4 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-muted-foreground">Generating mega-prompt... this may take a minute or two.</span>
          </div>
        )}

        {megaPrompt && (
          <div className="border rounded-xl bg-card mb-6 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30">
              <span className="font-semibold text-sm">
                Mega-Prompt #{megaPrompt.id}
                <span className="ml-2 text-xs text-muted-foreground font-normal">
                  {new Date(megaPrompt.created_at).toLocaleString()}
                </span>
              </span>
              <button
                onClick={copyToClipboard}
                className="px-3 py-1.5 rounded-md text-xs font-semibold bg-orange-600 hover:bg-orange-700 text-white transition"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="p-4 text-sm whitespace-pre-wrap break-words max-h-96 overflow-y-auto select-all">
              {megaPrompt.prompt_text}
            </pre>
          </div>
        )}

        <div className="flex items-center gap-2 mb-4">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <h2 className="font-semibold text-lg">Prompt Feed</h2>
        </div>

        <div className="border rounded-xl bg-card overflow-hidden">
          {prompts.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              No prompts yet. Be the first to submit one!
            </div>
          ) : (
            prompts.map((p) => (
              <div key={p.id} className="flex justify-between items-start gap-4 p-4 border-b last:border-b-0">
                <span className="flex-1 break-words">{p.prompt_text}</span>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded font-semibold ${p.is_malicious ? "bg-red-900/40 text-red-400" : p.status === "consumed" ? "bg-blue-900/40 text-blue-300" : "bg-green-900/40 text-green-400"}`}>
                    {p.is_malicious ? "filtered" : p.status}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(p.submitted_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <p className="text-center mt-6">
          <a href="/" className="text-red-500 hover:underline">&larr; Submit a Prompt</a>
        </p>
      </div>
    </div>
  );
}

function StatCard({ label, value, className }: { label: string; value?: number; className?: string }) {
  return (
    <div className="border rounded-xl bg-card p-4 text-center">
      <div className={`text-3xl font-black leading-none mb-1 ${className}`}>
        {value ?? "-"}
      </div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
