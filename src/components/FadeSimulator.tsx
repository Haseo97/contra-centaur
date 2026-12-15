"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Repeat2, TrendingDown, TrendingUp } from "lucide-react";
import type { TraderReceipt } from "@/types/centaur";

interface FadeSimulatorProps {
  traders: TraderReceipt[];
}

export function FadeSimulator({ traders }: FadeSimulatorProps) {
  const sortedByFade = useMemo(
    () => [...traders].sort((a, b) => b.fadeReturn30d - a.fadeReturn30d),
    [traders]
  );
  const [selectedHandle, setSelectedHandle] = useState(
    sortedByFade[0]?.handle ?? ""
  );
  const [capital, setCapital] = useState(2500);

  const trader =
    sortedByFade.find((t) => t.handle === selectedHandle) || sortedByFade[0];

  if (!trader) return null;

  const followPnl = Math.round((capital * trader.avgReturn30d) / 100);
  const fadePnl = Math.round((capital * trader.fadeReturn30d) / 100);
  const followFinal = Math.max(0, capital + followPnl);
  const fadeFinal = Math.max(0, capital + fadePnl);

  const maxFinal = Math.max(followFinal, fadeFinal, capital * 1.15);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Controls */}
      <div className="lg:col-span-5 bg-surface border-2 border-wire p-5 space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase px-2 py-0.5 bg-coral text-obsidian mb-2">
            <Repeat2 className="w-3.5 h-3.5" />
            30-DAY COUNTER-TRADE ENGINE
          </div>
          <h2 className="text-xl font-bold uppercase tracking-tight">
            Follow vs Fade Simulator
          </h2>
          <p className="text-xs font-mono text-muted mt-1">
            Simulate taking the exact opposite side of any tracked CT account over the past 30 days.
          </p>
        </div>

        {/* Select Trader */}
        <div className="space-y-2">
          <label className="block font-mono text-xs uppercase text-muted">
            Select Trader to Stress-Test
          </label>
          <div className="grid grid-cols-1 gap-2">
            {sortedByFade.slice(0, 6).map((t) => {
              const active = t.handle === trader.handle;
              return (
                <button
                  key={t.handle}
                  onClick={() => setSelectedHandle(t.handle)}
                  className={`px-3 py-2.5 border-2 font-mono text-xs flex items-center justify-between transition-all ${
                    active
                      ? "bg-surfaceElevated border-acid text-ink shadow-brutal-sm"
                      : "bg-obsidian border-wire text-muted hover:border-ink/40"
                  }`}
                >
                  <span className="font-bold">{t.handle}</span>
                  <span
                    className={
                      t.fadeReturn30d >= 0 ? "text-acid font-bold" : "text-coral"
                    }
                  >
                    Fade: {t.fadeReturn30d >= 0 ? "+" : ""}
                    {t.fadeReturn30d.toFixed(1)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Capital Slider */}
        <div className="space-y-2 pt-2 border-t-2 border-wire">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="uppercase text-muted">Position Size</span>
            <span className="text-acid font-bold text-base tabular-nums">
              ${capital.toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={500}
            max={25000}
            step={500}
            value={capital}
            onChange={(e) => setCapital(Number(e.target.value))}
            className="w-full acid-slider"
          />
          <div className="flex justify-between font-mono text-[10px] text-muted">
            <span>$500</span>
            <span>$10,000</span>
            <span>$25,000</span>
          </div>
        </div>
      </div>

      {/* Right Live Comparison Stage */}
      <div className="lg:col-span-7 bg-surface border-2 border-acid shadow-brutal p-6 flex flex-col justify-between gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-wire">
          <div>
            <div className="font-mono text-xs uppercase text-muted">
              30D Backtest Verdict for
            </div>
            <div className="font-mono text-2xl font-bold text-ink mt-0.5">
              {trader.handle}
            </div>
          </div>
          <div
            className={`px-3 py-1.5 font-mono text-xs font-bold uppercase border-2 ${
              fadePnl > followPnl
                ? "bg-coral text-obsidian border-obsidian"
                : "bg-acid text-obsidian border-obsidian"
            }`}
          >
            {fadePnl > followPnl ? "VERDICT: FADE THIS ACCOUNT" : "VERDICT: FOLLOW SMART MONEY"}
          </div>
        </div>

        {/* Side-by-side animated outcome bars */}
        <div className="space-y-5">
          {/* Strategy A: Follow */}
          <div className="p-4 bg-obsidian border-2 border-wire space-y-2.5">
            <div className="flex items-center justify-between font-mono">
              <span className="inline-flex items-center gap-2 text-xs uppercase text-muted">
                <TrendingUp className="w-4 h-4" />
                Copy-Trading {trader.handle}
              </span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  followPnl >= 0 ? "text-acid" : "text-coral"
                }`}
              >
                ${followFinal.toLocaleString()} ({followPnl >= 0 ? "+" : "-"}$
                {Math.abs(followPnl).toLocaleString()})
              </span>
            </div>
            <div className="w-full h-4 bg-surfaceElevated border border-wire overflow-hidden">
              <motion.div
                animate={{ width: `${Math.min(100, (followFinal / maxFinal) * 100)}%` }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className={`h-full ${followPnl >= 0 ? "bg-acid" : "bg-coral"}`}
              />
            </div>
          </div>

          {/* Strategy B: Inverse / Fade */}
          <div className="p-4 bg-obsidian border-2 border-acid space-y-2.5">
            <div className="flex items-center justify-between font-mono">
              <span className="inline-flex items-center gap-2 text-xs uppercase text-acid font-bold">
                <TrendingDown className="w-4 h-4" />
                Inverse / Fading {trader.handle}
              </span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  fadePnl >= 0 ? "text-acid" : "text-coral"
                }`}
              >
                ${fadeFinal.toLocaleString()} ({fadePnl >= 0 ? "+" : "-"}$
                {Math.abs(fadePnl).toLocaleString()})
              </span>
            </div>
            <div className="w-full h-4 bg-surfaceElevated border border-wire overflow-hidden">
              <motion.div
                animate={{ width: `${Math.min(100, (fadeFinal / maxFinal) * 100)}%` }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className={`h-full ${fadePnl >= 0 ? "bg-acid" : "bg-coral"}`}
              />
            </div>
          </div>
        </div>

        {/* Bottom Delta Callout */}
        <div className="p-4 bg-surfaceElevated border-2 border-wire font-mono text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted">
            Net Alpha Spread (Fade vs Follow on ${capital.toLocaleString()}):
          </span>
          <span className="text-base font-bold text-acid tabular-nums">
            {fadePnl - followPnl >= 0 ? "+" : "-"}$
            {Math.abs(fadePnl - followPnl).toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
