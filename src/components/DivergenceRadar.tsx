"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  Flame,
  MinusCircle,
  Share2,
  ShieldAlert,
} from "lucide-react";
import { downloadDivergencePng } from "@/lib/receipt-canvas";
import { getSanityVerdict, type SanityTone } from "@/lib/sanity-verdict";
import type { DivergenceSignal, TradeDirection } from "@/types/centaur";

const SANITY_OUTER_STYLES: Record<SanityTone, string> = {
  green: "border-acid shadow-brutal",
  yellow: "border-amberWarn shadow-brutal-dark",
  orange: "border-orange-500 shadow-brutal-coral",
  red: "border-coral shadow-brutal-coral",
  neutral: "border-wire shadow-brutal-dark",
};

const SANITY_BOX_STYLES: Record<SanityTone, string> = {
  green: "bg-acid/10 border-acid text-ink",
  yellow: "bg-amberWarn/10 border-amberWarn text-ink",
  orange: "bg-orange-500/15 border-orange-500 text-ink",
  red: "bg-coral/15 border-coral text-ink",
  neutral: "bg-surfaceElevated border-wire text-ink",
};

const SANITY_TITLE_STYLES: Record<SanityTone, string> = {
  green: "text-acid",
  yellow: "text-amberWarn",
  orange: "text-orange-400",
  red: "text-coral",
  neutral: "text-muted",
};

interface DivergenceRadarProps {
  divergences: DivergenceSignal[];
  onInspectTrader: (handle: string) => void;
  onNotify?: (msg: string, tone?: "acid" | "coral") => void;
}

export function DivergenceRadar({
  divergences,
  onInspectTrader,
  onNotify,
}: DivergenceRadarProps) {
  const [filter, setFilter] = useState<"ALL" | "EXTREME" | "DIVERGENT">("ALL");
  const [expandedAsset, setExpandedAsset] = useState<string | null>(
    divergences[0]?.asset ?? null
  );
  const [sanityAsset, setSanityAsset] = useState<string>(
    divergences[0]?.asset ?? ""
  );
  const [sanityDir, setSanityDir] = useState<TradeDirection>("LONG");

  useEffect(() => {
    if (divergences.length === 0) return;
    if (expandedAsset !== null && !divergences.some((d) => d.asset === expandedAsset)) {
      setExpandedAsset(null);
    }
    if (!divergences.some((d) => d.asset === sanityAsset)) {
      setSanityAsset(divergences[0].asset);
    }
  }, [divergences, expandedAsset, sanityAsset]);

  const sanityTarget =
    divergences.find((d) => d.asset === sanityAsset) || divergences[0];
  const sanityVerdict = sanityTarget
    ? getSanityVerdict(
        sanityDir,
        {
          direction: sanityTarget.smartMoneyDirection,
          pct: sanityTarget.smartMoneyPct,
        },
        {
          direction: sanityTarget.crowdDirection,
          pct: sanityTarget.crowdPct,
        }
      )
    : null;

  const visible = divergences.filter((d) => {
    if (filter === "EXTREME") return d.crowdingLevel === "EXTREME";
    if (filter === "DIVERGENT") return d.isDivergent;
    return true;
  });

  const shareOnX = (sig: DivergenceSignal) => {
    const text = encodeURIComponent(
      `🚨 ${sig.asset} DIVERGENCE ALERT (${sig.divergenceScore}%)\n\n` +
        `Top Sharpe Traders: ${sig.smartMoneyDirection} ${sig.smartMoneyPct}%\n` +
        `CT Crowd Consensus: ${sig.crowdDirection} ${sig.crowdPct}%\n` +
        `30D Fade Edge: ${sig.fadeEdge30d >= 0 ? "+" : ""}${sig.fadeEdge30d.toFixed(1)}%\n\n` +
        `Audited live via CONTRA on @centaur_io`
    );
    window.open(`https://x.com/intent/tweet?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-5">
      {/* Interactive Pre-Trade Sanity Check Bar */}
      {sanityTarget && sanityVerdict && (
        <div
          className={`p-4 sm:p-5 bg-surface border-2 transition-colors duration-150 ${
            SANITY_OUTER_STYLES[sanityVerdict.tone]
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase font-bold text-muted">
                PRE-TRADE SANITY CHECK // WHO&apos;S ON THE OTHER SIDE?
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted">I want to</span>
                <div className="inline-flex border-2 border-wire">
                  {(["LONG", "SHORT"] as const).map((dir) => (
                    <button
                      key={dir}
                      onClick={() => setSanityDir(dir)}
                      className={`px-3 py-1 font-mono text-xs font-bold uppercase transition-colors ${
                        sanityDir === dir
                          ? dir === "LONG"
                            ? "bg-acid text-obsidian"
                            : "bg-coral text-obsidian"
                          : "bg-obsidian text-muted hover:text-ink"
                      }`}
                    >
                      {dir}
                    </button>
                  ))}
                </div>
                <select
                  value={sanityTarget.asset}
                  onChange={(e) => setSanityAsset(e.target.value)}
                  className="px-3 py-1 bg-obsidian border-2 border-wire focus:border-acid outline-none font-mono text-xs font-bold text-ink"
                  aria-label="Select asset for pre-trade sanity check"
                >
                  {divergences.map((d) => (
                    <option key={d.asset} value={d.asset}>
                      {d.asset} / USD
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className={`px-4 py-3 border-2 font-mono text-xs flex items-start sm:items-center gap-3 transition-colors duration-150 ${
                SANITY_BOX_STYLES[sanityVerdict.tone]
              }`}
            >
              {sanityVerdict.tone === "green" ? (
                <CheckCircle2 className="w-5 h-5 text-acid shrink-0 mt-0.5 sm:mt-0" />
              ) : sanityVerdict.tone === "yellow" ? (
                <AlertTriangle className="w-5 h-5 text-amberWarn shrink-0 mt-0.5 sm:mt-0" />
              ) : sanityVerdict.tone === "orange" ? (
                <ShieldAlert className="w-5 h-5 text-orange-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : sanityVerdict.tone === "red" ? (
                <ShieldAlert className="w-5 h-5 text-coral shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <MinusCircle className="w-5 h-5 text-muted shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div>
                <div
                  className={`font-bold uppercase ${
                    SANITY_TITLE_STYLES[sanityVerdict.tone]
                  }`}
                >
                  {sanityVerdict.title}
                </div>
                <div className="text-muted mt-0.5">
                  Top Sharpe traders are{" "}
                  <strong className="text-ink">{sanityVerdict.smartLabel}</strong>{" "}
                  {sanityVerdict.conjunction} CT Crowd is{" "}
                  <strong className="text-ink">{sanityVerdict.crowdLabel}</strong>.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-tight">
            Smart Money vs CT Crowd Radar
          </h2>
          <p className="text-xs sm:text-sm font-mono text-muted mt-0.5">
            Detects assets where top-Sharpe traders position directly against crowded CT consensus.
          </p>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-xs">
          {(["ALL", "EXTREME", "DIVERGENT"] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 uppercase font-bold border-2 transition-all ${
                  active
                    ? "bg-acid text-obsidian border-obsidian shadow-brutal-dark"
                    : "bg-surface text-muted border-wire hover:border-acid hover:text-ink"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      {visible.length === 0 ? (
        <div className="p-8 bg-surface border-2 border-wire text-center font-mono text-xs text-muted space-y-2">
          <div className="text-ink font-bold uppercase">
            No {filter.toLowerCase()} divergence signals right now
          </div>
          <button
            onClick={() => setFilter("ALL")}
            className="px-3 py-1.5 bg-acid text-obsidian font-bold uppercase border-2 border-obsidian"
          >
            Show All Assets
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {visible.map((sig, idx) => {
          const isOpen = expandedAsset === sig.asset;
          const isExtreme = sig.crowdingLevel === "EXTREME";

          return (
            <motion.div
              key={sig.asset}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05, type: "spring", stiffness: 320, damping: 28 }}
              whileHover={{ y: -2 }}
              className={`bg-surface border-2 p-5 transition-shadow ${
                isExtreme
                  ? "border-coral shadow-brutal-coral"
                  : sig.isDivergent
                  ? "border-acid shadow-brutal"
                  : "border-wire shadow-brutal-dark"
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`px-3 py-1.5 font-mono text-lg font-bold border-2 ${
                      isExtreme
                        ? "bg-coral text-obsidian border-obsidian"
                        : "bg-acid text-obsidian border-obsidian"
                    }`}
                  >
                    {sig.asset}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-xs uppercase font-bold">
                      {isExtreme ? (
                        <Flame className="w-3.5 h-3.5 text-coral" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-acid" />
                      )}
                      <span className={isExtreme ? "text-coral" : "text-acid"}>
                        {sig.crowdingLevel} · {sig.divergenceScore}% SPLIT
                      </span>
                    </div>
                    <div className="font-mono text-xs text-muted mt-0.5">
                      Live provenance: <span className="text-ink">{sig.liveCallRatio}%</span> · 30D
                      Fade Edge:{" "}
                      <span
                        className={
                          sig.fadeEdge30d >= 0 ? "text-acid font-bold" : "text-coral font-bold"
                        }
                      >
                        {sig.fadeEdge30d >= 0 ? "+" : ""}
                        {sig.fadeEdge30d.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      downloadDivergencePng(sig);
                      onNotify?.(`Downloaded ${sig.asset} Divergence PNG Card`, "acid");
                    }}
                    title="Download PNG Alert Card"
                    className="p-2 bg-surfaceElevated border-2 border-wire hover:border-acid hover:text-acid transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => shareOnX(sig)}
                    title="Share Divergence on X"
                    className="p-2 bg-surfaceElevated border-2 border-wire hover:border-acid hover:text-acid transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Split Tug-of-War Bars */}
              <div className="grid grid-cols-2 gap-4 mt-5">
                <div className="p-3 bg-surfaceElevated border-2 border-wire">
                  <div className="font-mono text-[11px] uppercase text-muted">
                    Top Sharpe Traders ({sig.smartMoneyCount})
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {sig.smartMoneyDirection === "LONG" ? (
                      <ArrowUpRight className="w-5 h-5 text-acid" />
                    ) : (
                      <ArrowDownRight className="w-5 h-5 text-coral" />
                    )}
                    <span
                      className={`font-mono text-xl font-bold tabular-nums ${
                        sig.smartMoneyDirection === "LONG" ? "text-acid" : "text-coral"
                      }`}
                    >
                      {sig.smartMoneyDirection} {sig.smartMoneyPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-obsidian mt-2 overflow-hidden border border-wire">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sig.smartMoneyPct}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full ${
                        sig.smartMoneyDirection === "LONG" ? "bg-acid" : "bg-coral"
                      }`}
                    />
                  </div>
                </div>

                <div className="p-3 bg-surfaceElevated border-2 border-wire">
                  <div className="font-mono text-[11px] uppercase text-muted">
                    CT Crowd Consensus ({sig.crowdCount})
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    {sig.crowdDirection === "LONG" ? (
                      <ArrowUpRight className="w-5 h-5 text-acid" />
                    ) : (
                      <ArrowDownRight className="w-5 h-5 text-coral" />
                    )}
                    <span
                      className={`font-mono text-xl font-bold tabular-nums ${
                        sig.crowdDirection === "LONG" ? "text-acid" : "text-coral"
                      }`}
                    >
                      {sig.crowdDirection} {sig.crowdPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-obsidian mt-2 overflow-hidden border border-wire">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sig.crowdPct}%` }}
                      transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                      className={`h-full ${
                        sig.crowdDirection === "LONG" ? "bg-acid" : "bg-coral"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Expandable War-Room Voices */}
              <button
                onClick={() => setExpandedAsset(isOpen ? null : sig.asset)}
                className="w-full mt-4 pt-3 border-t-2 border-wire flex items-center justify-between font-mono text-xs uppercase text-muted hover:text-acid transition-colors"
              >
                <span>
                  {isOpen ? "Hide Live Receipts & Source Calls" : "Inspect Smart Money vs Crowd Receipts"}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-acid" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-2">
                        <div className="font-mono text-[11px] uppercase font-bold text-acid">
                          Smart Money Side
                        </div>
                        {sig.smartMoneyVoices.map((v, i) => (
                          <div
                            key={`${v.handle}-${i}`}
                            className="p-2.5 bg-obsidian border border-wire space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono">
                              <button
                                onClick={() => onInspectTrader(v.handle)}
                                className="font-bold text-ink hover:text-acid underline decoration-wire underline-offset-2"
                              >
                                {v.handle}
                              </button>
                              <span className="text-[11px] text-acid">
                                SR {v.sharpe.toFixed(2)} · {v.winRate}% WR
                              </span>
                            </div>
                            {v.excerpt && (
                              <p className="text-muted leading-snug line-clamp-2">
                                &ldquo;{v.excerpt}&rdquo;
                              </p>
                            )}
                            <div className="flex items-center justify-between font-mono text-[10px] text-muted pt-0.5">
                              <span className="uppercase px-1.5 py-0.5 bg-surfaceElevated text-ink">
                                {v.provenance}
                              </span>
                              {v.sourceUrl && (
                                <a
                                  href={v.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 hover:text-acid"
                                >
                                  Source <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2">
                        <div className="font-mono text-[11px] uppercase font-bold text-coral">
                          Crowded / Fade Side
                        </div>
                        {sig.crowdVoices.map((v, i) => (
                          <div
                            key={`${v.handle}-${i}`}
                            className="p-2.5 bg-obsidian border border-wire space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono">
                              <button
                                onClick={() => onInspectTrader(v.handle)}
                                className="font-bold text-ink hover:text-coral underline decoration-wire underline-offset-2"
                              >
                                {v.handle}
                              </button>
                              <span className="text-[11px] text-coral">
                                SR {v.sharpe.toFixed(2)} · {v.winRate}% WR
                              </span>
                            </div>
                            {v.excerpt && (
                              <p className="text-muted leading-snug line-clamp-2">
                                &ldquo;{v.excerpt}&rdquo;
                              </p>
                            )}
                            <div className="flex items-center justify-between font-mono text-[10px] text-muted pt-0.5">
                              <span
                                className={`uppercase px-1.5 py-0.5 ${
                                  v.provenance === "retrospective"
                                    ? "bg-amberWarn/20 text-amberWarn"
                                    : "bg-surfaceElevated text-ink"
                                }`}
                              >
                                {v.provenance}
                              </span>
                              {v.sourceUrl && (
                                <a
                                  href={v.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 hover:text-coral"
                                >
                                  Source <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
      )}
    </div>
  );
}
