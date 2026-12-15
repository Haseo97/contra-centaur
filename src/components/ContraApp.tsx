"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  FileCheck2,
  Github,
  KeyRound,
  Radar,
  RefreshCw,
  Repeat2,
  Zap,
} from "lucide-react";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { DivergenceRadar } from "@/components/DivergenceRadar";
import { FadeSimulator } from "@/components/FadeSimulator";
import { ReceiptAudit } from "@/components/ReceiptAudit";
import { TickerTape } from "@/components/TickerTape";
import type { ContraPayload } from "@/types/centaur";

type TabId = "radar" | "receipts" | "fade";

interface ContraAppProps {
  initialData: ContraPayload;
}

const GITHUB_REPO_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/Haseo97/contra-centaur";

const TABS: Array<{ id: TabId; label: string; icon: typeof Radar }> = [
  { id: "radar", label: "Divergence Radar", icon: Radar },
  { id: "receipts", label: "CT Receipt Audit", icon: FileCheck2 },
  { id: "fade", label: "30D Fade Simulator", icon: Repeat2 },
];

export function ContraApp({ initialData }: ContraAppProps) {
  const [data, setData] = useState<ContraPayload>(initialData);
  const [activeTab, setActiveTab] = useState<TabId>("radar");
  const [selectedTrader, setSelectedTrader] = useState<string | null>(
    initialData.traders[0]?.handle ?? null
  );
  const [apiKey, setApiKey] = useState("");
  const apiKeyRef = useRef("");
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: "acid" | "coral" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string, tone: "acid" | "coral" = "acid") => {
    setToast({ msg, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const fetchLive = useCallback(
    async (overrideKey?: string, silent = false) => {
      setRefreshing(true);
      try {
        const keyToUse = overrideKey !== undefined ? overrideKey : apiKeyRef.current;
        const res = await fetch("/api/contra", {
          headers: keyToUse ? { "x-centaur-key": keyToUse } : undefined,
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const next: ContraPayload = await res.json();
        setData(next);
        if (next.traders.length > 0) {
          setSelectedTrader((prev) =>
            prev && next.traders.some((t) => t.handle.toLowerCase() === prev.toLowerCase())
              ? prev
              : next.traders[0].handle
          );
        }
        if (!silent) {
          notify(
            next.mode === "live"
              ? `Synced live Centaur v2 (${next.summary.activePositions} positions)`
              : "Loaded fallback snapshot — add Centaur API key for live stream",
            next.mode === "live" ? "acid" : "coral"
          );
        }
      } catch {
        notify("Failed to reach /api/contra — check network or API key", "coral");
      } finally {
        setRefreshing(false);
      }
    },
    [notify]
  );

  // Hydrate saved session API key once on mount (prevents double-fetch loop)
  useEffect(() => {
    const saved = window.sessionStorage.getItem("contra_centaur_key");
    if (saved) {
      apiKeyRef.current = saved;
      setApiKey(saved);
      fetchLive(saved, true);
    }
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [fetchLive]);

  // Terminal keyboard shortcuts: 1, 2, 3 for tabs; R to refresh; K for API key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "1") setActiveTab("radar");
      else if (e.key === "2") setActiveTab("receipts");
      else if (e.key === "3") setActiveTab("fade");
      else if (e.key.toLowerCase() === "r") fetchLive();
      else if (e.key.toLowerCase() === "k") setModalOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fetchLive]);

  const handleSaveKey = (newKey: string) => {
    apiKeyRef.current = newKey;
    setApiKey(newKey);
    if (newKey) {
      window.sessionStorage.setItem("contra_centaur_key", newKey);
    } else {
      window.sessionStorage.removeItem("contra_centaur_key");
    }
    fetchLive(newKey);
  };

  const handleInspectTrader = (handle: string) => {
    setSelectedTrader(handle);
    setActiveTab("receipts");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Kinetic Acid Tape Marquee */}
      <TickerTape items={data.tickerItems} />

      {/* Main Header */}
      <header className="border-b-2 border-wire bg-obsidian/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-acid text-obsidian border-2 border-obsidian shadow-brutal-dark flex items-center justify-center font-mono font-bold text-lg">
              C/
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight uppercase">
                  CONTRA
                </h1>
                <span className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-surfaceElevated border border-wire text-acid">
                  CENTAUR API v2
                </span>
              </div>
              <p className="font-mono text-[11px] text-muted">
                CT Divergence Radar × Live/Hindsight Receipt Audit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-2 font-mono text-xs font-bold uppercase bg-surface border-2 border-wire text-ink hover:border-acid hover:text-acid transition-colors"
              title="View Open Source Code on GitHub (MIT)"
            >
              <Github className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open Source</span>
            </a>

            <button
              onClick={() => setModalOpen(true)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 font-mono text-xs font-bold uppercase border-2 transition-all ${
                data.mode === "live"
                  ? "bg-surfaceElevated border-acid text-acid"
                  : "bg-amberWarn/15 border-amberWarn text-amberWarn hover:bg-amberWarn hover:text-obsidian"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  data.mode === "live" ? "bg-acid animate-pulse" : "bg-amberWarn"
                }`}
              />
              <KeyRound className="w-3.5 h-3.5" />
              {data.mode === "live" ? "LIVE CENTAUR" : "CONNECT API KEY"}
            </button>

            <button
              onClick={() => fetchLive()}
              disabled={refreshing}
              className="p-2.5 bg-surface border-2 border-wire hover:border-acid hover:text-acid transition-colors disabled:opacity-50"
              title="Refresh Centaur feed"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Hero Telemetry Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 font-mono">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-surface border-2 border-coral shadow-brutal-coral"
          >
            <div className="text-[11px] uppercase text-muted flex items-center justify-between">
              <span>Extreme Divergences</span>
              <Zap className="w-3.5 h-3.5 text-coral" />
            </div>
            <div className="text-3xl font-bold text-coral mt-1 tabular-nums">
              {data.summary.extremeDivergences}
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              of {data.summary.trackedAssets} tracked assets
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="p-4 bg-surface border-2 border-acid shadow-brutal"
          >
            <div className="text-[11px] uppercase text-muted flex items-center justify-between">
              <span>Top 30D Fade ROI</span>
              <Repeat2 className="w-3.5 h-3.5 text-acid" />
            </div>
            <div className="text-3xl font-bold text-acid mt-1 tabular-nums">
              +{data.summary.bestFadeRoi30d.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              counter-trading CT extremes
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-4 bg-surface border-2 border-wire shadow-brutal-dark"
          >
            <div className="text-[11px] uppercase text-muted flex items-center justify-between">
              <span>Avg Live Provenance</span>
              <FileCheck2 className="w-3.5 h-3.5 text-ink" />
            </div>
            <div className="text-3xl font-bold text-ink mt-1 tabular-nums">
              {data.summary.avgLiveRatio}%
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              live vs retrospective calls
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="p-4 bg-surface border-2 border-wire shadow-brutal-dark"
          >
            <div className="text-[11px] uppercase text-muted flex items-center justify-between">
              <span>Active Positions</span>
              <Activity className="w-3.5 h-3.5 text-acid" />
            </div>
            <div className="text-3xl font-bold text-ink mt-1 tabular-nums">
              {data.summary.activePositions}
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              across {data.summary.trackedTraders} audited traders
            </div>
          </motion.div>
        </section>

        {/* Fluid Shared-Element Tab Bar */}
        <nav className="flex items-center gap-2 overflow-x-auto pb-1 border-b-2 border-wire">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2.5 font-mono text-xs sm:text-sm font-bold uppercase whitespace-nowrap flex items-center gap-2 transition-colors ${
                  active ? "text-obsidian" : "text-muted hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeTabPill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-acid border-2 border-obsidian"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Module Stage */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === "radar" && (
              <DivergenceRadar
                divergences={data.divergences}
                onInspectTrader={handleInspectTrader}
                onNotify={notify}
              />
            )}
            {activeTab === "receipts" && (
              <ReceiptAudit
                traders={data.traders}
                selectedHandle={selectedTrader}
                onSelectHandle={setSelectedTrader}
                onNotify={notify}
              />
            )}
            {activeTab === "fade" && <FadeSimulator traders={data.traders} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-wire bg-surface py-4 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              CONTRA // Built for the{" "}
              <span className="text-acid font-bold">Centaur Builder Challenge</span>
            </span>
            <span className="text-wire">|</span>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink hover:text-acid transition-colors font-bold"
            >
              <Github className="w-3.5 h-3.5" />
              Open Source (MIT)
            </a>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-muted/80">
              Shortcuts: [1-3] Tabs · [R] Refresh · [K] API Key
            </span>
            <span>Endpoints: {data.endpointsUsed.join(" · ")}</span>
          </div>
        </div>
      </footer>

      {/* Tactile Brutalist Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 font-mono text-xs font-bold uppercase border-2 max-w-sm ${
              toast.tone === "coral"
                ? "bg-obsidian text-coral border-coral shadow-brutal-coral"
                : "bg-obsidian text-acid border-acid shadow-brutal"
            }`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* API Key Modal */}
      <ApiKeyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        currentKey={apiKey}
        onSave={handleSaveKey}
        mode={data.mode}
        statusNote={data.statusNote}
      />
    </div>
  );
}
