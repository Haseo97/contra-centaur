"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Search,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { downloadTraderReceiptPng } from "@/lib/receipt-canvas";
import type { TraderReceipt } from "@/types/centaur";

interface ReceiptAuditProps {
  traders: TraderReceipt[];
  selectedHandle: string | null;
  onSelectHandle: (handle: string) => void;
  onNotify?: (msg: string, tone?: "acid" | "coral") => void;
}

function AlphaDecayChart({ trader }: { trader: TraderReceipt }) {
  const points = [
    { label: "1D", val: trader.avgReturn1d },
    { label: "7D", val: trader.avgReturn7d },
    { label: "30D", val: trader.avgReturn30d },
  ];

  const maxAbs = Math.max(15, ...points.map((p) => Math.abs(p.val)));
  const width = 420;
  const height = 150;
  const padX = 48;
  const padY = 24;
  const midY = height / 2;

  const coords = points.map((p, i) => {
    const x = padX + (i * (width - padX * 2)) / 2;
    const y = midY - (p.val / maxAbs) * (midY - padY);
    return { ...p, x, y };
  });

  const pathD = `M ${coords[0].x} ${coords[0].y} L ${coords[1].x} ${coords[1].y} L ${coords[2].x} ${coords[2].y}`;
  const strokeColor = trader.avgReturn30d >= 0 ? "#C8FF00" : "#FF4D4D";

  return (
    <div className="bg-obsidian border-2 border-wire p-3.5">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase text-muted mb-2">
        <span>Alpha Decay Curve (1D → 7D → 30D)</span>
        <span className={trader.avgReturn30d >= 0 ? "text-acid" : "text-coral"}>
          {trader.avgReturn30d >= trader.avgReturn1d ? "COMPOUNDING EDGE" : "DECAYING / EXIT LIQ"}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 overflow-visible"
        role="img"
        aria-label="Alpha Decay Curve"
      >
        {/* Zero line */}
        <line
          x1={padX - 16}
          y1={midY}
          x2={width - padX + 16}
          y2={midY}
          stroke="#2E2E35"
          strokeDasharray="4 4"
          strokeWidth={1.5}
        />
        <text x={8} y={midY + 4} fill="#6E6E78" fontSize="11" fontFamily="monospace">
          0%
        </text>

        {/* Animated curve */}
        <motion.path
          key={trader.handle}
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={3.5}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Nodes */}
        {coords.map((c) => (
          <g key={c.label}>
            <circle
              cx={c.x}
              cy={c.y}
              r={6}
              fill="#0C0C0D"
              stroke={c.val >= 0 ? "#C8FF00" : "#FF4D4D"}
              strokeWidth={3}
            />
            <text
              x={c.x}
              y={c.y - 12}
              textAnchor="middle"
              fill={c.val >= 0 ? "#C8FF00" : "#FF4D4D"}
              fontSize="12"
              fontWeight="bold"
              fontFamily="monospace"
            >
              {c.val >= 0 ? "+" : ""}
              {c.val.toFixed(1)}%
            </text>
            <text
              x={c.x}
              y={height - 4}
              textAnchor="middle"
              fill="#9A9AA3"
              fontSize="11"
              fontFamily="monospace"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ReceiptAudit({
  traders,
  selectedHandle,
  onSelectHandle,
  onNotify,
}: ReceiptAuditProps) {
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"ALL" | "SMART_MONEY" | "FADE_CANDIDATE">("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return traders.filter((t) => {
      if (tierFilter !== "ALL" && t.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        t.handle.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.archetype.toLowerCase().includes(q)
      );
    });
  }, [traders, query, tierFilter]);

  const activeTrader =
    traders.find((t) => t.handle.toLowerCase() === selectedHandle?.toLowerCase()) ||
    filtered[0] ||
    traders[0];

  const shareReceiptOnX = (t: TraderReceipt) => {
    const text = encodeURIComponent(
      `🧾 CT RECEIPT AUDIT: ${t.handle}\n\n` +
        `Credibility Score: ${t.credibilityScore}/100\n` +
        `Live Calls: ${t.liveRatio}% (${t.liveCount} live / ${t.retrospectiveCount} hindsight)\n` +
        `Alpha Decay: 1D ${t.avgReturn1d >= 0 ? "+" : ""}${t.avgReturn1d}% → 7D ${
          t.avgReturn7d >= 0 ? "+" : ""
        }${t.avgReturn7d}% → 30D ${t.avgReturn30d >= 0 ? "+" : ""}${t.avgReturn30d}%\n` +
        `30D Fade ROI: ${t.fadeReturn30d >= 0 ? "+" : ""}${t.fadeReturn30d}%\n\n` +
        `Audited via CONTRA on @centaur_io`
    );
    window.open(`https://x.com/intent/tweet?text=${text}`, "_blank", "noopener,noreferrer");
  };

  if (!activeTrader) return null;

  const isFade = activeTrader.tier === "FADE_CANDIDATE";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Trader Roster */}
      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px]">
          {(
            [
              { id: "ALL", label: `ALL (${traders.length})` },
              {
                id: "SMART_MONEY",
                label: `SMART (${traders.filter((t) => t.tier === "SMART_MONEY").length})`,
              },
              {
                id: "FADE_CANDIDATE",
                label: `FADE (${traders.filter((t) => t.tier === "FADE_CANDIDATE").length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setTierFilter(f.id)}
              className={`px-2.5 py-1.5 font-bold uppercase border-2 transition-colors ${
                tierFilter === f.id
                  ? f.id === "FADE_CANDIDATE"
                    ? "bg-coral text-obsidian border-obsidian"
                    : "bg-acid text-obsidian border-obsidian"
                  : "bg-surface text-muted border-wire hover:border-acid hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search handle or archetype..."
            className="w-full pl-10 pr-3.5 py-2.5 bg-surface border-2 border-wire focus:border-acid outline-none font-mono text-xs text-ink"
          />
        </div>

        <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filtered.length === 0 && (
            <div className="p-4 bg-surface border-2 border-wire font-mono text-xs text-muted text-center">
              No trader matches &ldquo;{query}&rdquo;.
            </div>
          )}
          {filtered.map((t) => {
            const selected = t.handle === activeTrader.handle;
            const fade = t.tier === "FADE_CANDIDATE";
            return (
              <motion.button
                key={t.handle}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectHandle(t.handle)}
                className={`w-full text-left p-3.5 border-2 transition-all flex items-center justify-between gap-3 ${
                  selected
                    ? fade
                      ? "bg-surfaceElevated border-coral shadow-brutal-coral"
                      : "bg-surfaceElevated border-acid shadow-brutal"
                    : "bg-surface border-wire hover:border-ink/40"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-ink truncate">
                      {t.handle}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        fade
                          ? "bg-coral text-obsidian"
                          : t.tier === "SMART_MONEY"
                          ? "bg-acid text-obsidian"
                          : "bg-wire text-ink"
                      }`}
                    >
                      {t.tier === "FADE_CANDIDATE"
                        ? "FADE"
                        : t.tier === "SMART_MONEY"
                        ? "SMART"
                        : "CROWD"}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-muted truncate mt-0.5">
                    {t.archetype}
                  </div>
                </div>
                <div className="text-right font-mono shrink-0">
                  <div
                    className={`text-sm font-bold tabular-nums ${
                      t.credibilityScore >= 70
                        ? "text-acid"
                        : t.credibilityScore <= 35
                        ? "text-coral"
                        : "text-amberWarn"
                    }`}
                  >
                    {t.credibilityScore}/100
                  </div>
                  <div className="text-[11px] text-muted">{t.liveRatio}% live</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Right Receipt Dossier */}
      <motion.div
        key={activeTrader.handle}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        className={`lg:col-span-7 bg-surface border-2 p-5 sm:p-6 space-y-5 ${
          isFade ? "border-coral shadow-brutal-coral" : "border-acid shadow-brutal"
        }`}
      >
        {/* Top Receipt Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-wire">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase px-2 py-0.5 mb-2 bg-obsidian border border-wire">
              {isFade ? (
                <ShieldAlert className="w-3.5 h-3.5 text-coral" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-acid" />
              )}
              <span className={isFade ? "text-coral" : "text-acid"}>
                {activeTrader.archetype}
              </span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight">
              {activeTrader.handle}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                downloadTraderReceiptPng(activeTrader);
                onNotify?.(`Downloaded ${activeTrader.handle} PNG Receipt`, "acid");
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-bold uppercase bg-acid text-obsidian border-2 border-obsidian shadow-brutal-dark hover:-translate-y-0.5 transition-transform"
            >
              <Download className="w-3.5 h-3.5" />
              PNG Receipt
            </button>
            <button
              onClick={() => shareReceiptOnX(activeTrader)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-xs font-bold uppercase bg-surfaceElevated text-ink border-2 border-wire hover:border-acid hover:text-acid transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Post on X
            </button>
          </div>
        </div>

        {/* 4 Key Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
          <div className="p-3 bg-obsidian border-2 border-wire">
            <div className="text-[11px] text-muted uppercase">Credibility</div>
            <div
              className={`text-2xl font-bold mt-1 ${
                activeTrader.credibilityScore >= 70 ? "text-acid" : "text-coral"
              }`}
            >
              {activeTrader.credibilityScore}
              <span className="text-xs text-muted">/100</span>
            </div>
          </div>
          <div className="p-3 bg-obsidian border-2 border-wire">
            <div className="text-[11px] text-muted uppercase">Live Ratio</div>
            <div
              className={`text-2xl font-bold mt-1 ${
                activeTrader.liveRatio >= 70 ? "text-acid" : "text-amberWarn"
              }`}
            >
              {activeTrader.liveRatio}%
            </div>
          </div>
          <div className="p-3 bg-obsidian border-2 border-wire">
            <div className="text-[11px] text-muted uppercase">Sharpe / WR</div>
            <div className="text-2xl font-bold mt-1 text-ink">
              {activeTrader.sharpeRatio.toFixed(2)}
              <span className="text-xs text-muted ml-1">({activeTrader.winRate}%)</span>
            </div>
          </div>
          <div className="p-3 bg-obsidian border-2 border-wire">
            <div className="text-[11px] text-muted uppercase">30D Fade ROI</div>
            <div
              className={`text-2xl font-bold mt-1 ${
                activeTrader.fadeReturn30d > 0 ? "text-coral" : "text-muted"
              }`}
            >
              {activeTrader.fadeReturn30d >= 0 ? "+" : ""}
              {activeTrader.fadeReturn30d.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Provenance Breakdown Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase text-muted">
            <span>Provenance Breakdown (Live vs Hindsight vs Assumed)</span>
            <span className="text-ink">
              {activeTrader.liveCount}L · {activeTrader.retrospectiveCount}R ·{" "}
              {activeTrader.assumedCount}A
            </span>
          </div>
          <div className="w-full h-3 bg-obsidian border-2 border-wire flex overflow-hidden">
            <div
              className="bg-acid h-full transition-all duration-500"
              style={{ width: `${activeTrader.liveRatio}%` }}
            />
            <div
              className="bg-amberWarn h-full transition-all duration-500"
              style={{
                width: `${Math.round(
                  (activeTrader.retrospectiveCount /
                    Math.max(
                      1,
                      activeTrader.liveCount +
                        activeTrader.retrospectiveCount +
                        activeTrader.assumedCount
                    )) *
                    100
                )}%`,
              }}
            />
            <div className="bg-wire h-full flex-1" />
          </div>
        </div>

        {/* Alpha Decay Curve */}
        <AlphaDecayChart trader={activeTrader} />

        {/* Verified Source Calls */}
        <div className="space-y-2">
          <div className="font-mono text-xs uppercase font-bold text-muted">
            Tracked Source Receipts ({activeTrader.recentCalls.length})
          </div>
          <div className="space-y-2">
            {activeTrader.recentCalls.map((call) => (
              <div
                key={call.id}
                className="p-3 bg-obsidian border border-wire flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono">
                    <span
                      className={`px-1.5 py-0.5 font-bold ${
                        call.direction === "LONG"
                          ? "bg-acid text-obsidian"
                          : "bg-coral text-obsidian"
                      }`}
                    >
                      {call.direction} {call.asset}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 uppercase text-[10px] ${
                        call.provenance === "retrospective"
                          ? "bg-amberWarn/20 text-amberWarn"
                          : "bg-surfaceElevated text-muted"
                      }`}
                    >
                      {call.provenance}
                    </span>
                    {call.entryPrice !== null && (
                      <span className="text-muted">Entry: ${call.entryPrice}</span>
                    )}
                  </div>
                  {call.excerpt && (
                    <p className="text-muted line-clamp-1">&ldquo;{call.excerpt}&rdquo;</p>
                  )}
                </div>
                <div className="flex items-center gap-3 font-mono shrink-0">
                  {call.return30d !== null && (
                    <span
                      className={`font-bold ${
                        call.return30d >= 0 ? "text-acid" : "text-coral"
                      }`}
                    >
                      30D: {call.return30d >= 0 ? "+" : ""}
                      {call.return30d.toFixed(1)}%
                    </span>
                  )}
                  {call.sourceUrl && (
                    <a
                      href={call.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-acid"
                      aria-label="Open original post"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
