"use client";

import type { ContraPayload } from "@/types/centaur";

interface TickerTapeProps {
  items: ContraPayload["tickerItems"];
}

export function TickerTape({ items }: TickerTapeProps) {
  const loop = [...items, ...items];

  return (
    <div className="w-full bg-acid text-obsidian border-b-2 border-obsidian overflow-hidden select-none">
      <div className="animate-ticker py-2 flex items-center gap-8 font-mono text-xs font-bold tracking-wider uppercase">
        {loop.map((item, idx) => (
          <div key={`${item.asset}-${idx}`} className="flex items-center gap-2.5 shrink-0">
            <span className="px-1.5 py-0.5 bg-obsidian text-acid font-bold">
              {item.asset}
            </span>
            <span>{item.label}</span>
            <span
              className={`px-1.5 py-0.5 font-bold ${
                item.tone === "coral"
                  ? "bg-coral text-obsidian"
                  : item.tone === "amber"
                  ? "bg-obsidian text-amberWarn"
                  : "bg-obsidian text-ink"
              }`}
            >
              {item.delta}
            </span>
            <span className="opacity-40 ml-3">///</span>
          </div>
        ))}
      </div>
    </div>
  );
}
