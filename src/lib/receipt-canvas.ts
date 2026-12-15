import type { DivergenceSignal, TraderReceipt } from "@/types/centaur";

/**
 * Generates a crisp 1200x675 Acid Tape Brutalist PNG receipt card
 * directly in the browser for 1-click download and sharing on X.
 */
export function downloadTraderReceiptPng(trader: TraderReceipt): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Base canvas
  ctx.fillStyle = "#0C0C0D";
  ctx.fillRect(0, 0, 1200, 675);

  // Subtle grid
  ctx.strokeStyle = "#1B1B1F";
  ctx.lineWidth = 1;
  for (let x = 0; x < 1200; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 675);
    ctx.stroke();
  }
  for (let y = 0; y < 675; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Acid tape top strip
  const accent = trader.tier === "FADE_CANDIDATE" ? "#FF4D4D" : "#C8FF00";
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1200, 44);
  ctx.fillStyle = "#0C0C0D";
  ctx.font = "bold 18px monospace";
  ctx.fillText(
    "CONTRA // CT RECEIPT & ALPHA DECAY AUDIT  ·  POWERED BY CENTAUR API  ·  VERIFIED PROVENANCE",
    36,
    29
  );

  // Main brutalist card shadow + box
  ctx.fillStyle = accent;
  ctx.fillRect(56, 84, 1096, 540);
  ctx.fillStyle = "#141416";
  ctx.fillRect(48, 76, 1096, 540);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 76, 1096, 540);

  // Trader header (bounded maxWidth to avoid colliding with Credibility badge)
  ctx.fillStyle = "#FAFAFA";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(trader.handle, 88, 152, 760);

  ctx.fillStyle = "#9A9AA3";
  ctx.font = "600 22px monospace";
  ctx.fillText(trader.archetype.toUpperCase(), 88, 192, 760);

  // Credibility badge
  ctx.fillStyle = accent;
  ctx.fillRect(880, 108, 224, 92);
  ctx.fillStyle = "#0C0C0D";
  ctx.font = "bold 16px monospace";
  ctx.fillText("CREDIBILITY SCORE", 902, 136);
  ctx.font = "bold 44px monospace";
  ctx.fillText(`${trader.credibilityScore}/100`, 902, 184);

  // 4 Metric Boxes
  const metrics = [
    { label: "LIVE CALLS", val: `${trader.liveRatio}%`, color: trader.liveRatio >= 70 ? "#C8FF00" : "#FFB800" },
    { label: "WIN RATE", val: `${trader.winRate}%`, color: "#FAFAFA" },
    { label: "SHARPE RATIO", val: `${trader.sharpeRatio.toFixed(2)}`, color: trader.sharpeRatio >= 1 ? "#C8FF00" : "#FF4D4D" },
    { label: "30D FADE ROI", val: `${trader.fadeReturn30d >= 0 ? "+" : ""}${trader.fadeReturn30d.toFixed(1)}%`, color: trader.fadeReturn30d > 0 ? "#FF4D4D" : "#9A9AA3" },
  ];

  metrics.forEach((m, i) => {
    const x = 88 + i * 256;
    const y = 240;
    ctx.fillStyle = "#1C1C20";
    ctx.fillRect(x, y, 236, 118);
    ctx.strokeStyle = "#2E2E35";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 236, 118);

    ctx.fillStyle = "#9A9AA3";
    ctx.font = "bold 15px monospace";
    ctx.fillText(m.label, x + 20, y + 36);

    ctx.fillStyle = m.color;
    ctx.font = "bold 36px monospace";
    ctx.fillText(m.val, x + 20, y + 90);
  });

  // Alpha Decay Strip (1D -> 7D -> 30D)
  ctx.fillStyle = "#1C1C20";
  ctx.fillRect(88, 390, 1016, 150);
  ctx.strokeStyle = "#2E2E35";
  ctx.strokeRect(88, 390, 1016, 150);

  ctx.fillStyle = "#9A9AA3";
  ctx.font = "bold 16px monospace";
  ctx.fillText("ALPHA DECAY CURVE  (1D  →  7D  →  30D POST-CALL RETURN)", 114, 426);

  const horizons = [
    { label: "1D RETURN", val: trader.avgReturn1d },
    { label: "7D RETURN", val: trader.avgReturn7d },
    { label: "30D RETURN", val: trader.avgReturn30d },
  ];

  horizons.forEach((h, i) => {
    const x = 114 + i * 320;
    ctx.fillStyle = "#9A9AA3";
    ctx.font = "600 15px monospace";
    ctx.fillText(h.label, x, 466);
    ctx.fillStyle = h.val >= 0 ? "#C8FF00" : "#FF4D4D";
    ctx.font = "bold 34px monospace";
    ctx.fillText(`${h.val >= 0 ? "+" : ""}${h.val.toFixed(1)}%`, x, 512);
  });

  // Footer
  ctx.fillStyle = "#9A9AA3";
  ctx.font = "600 15px monospace";
  ctx.fillText(
    `PROVENANCE: ${trader.liveCount} LIVE · ${trader.retrospectiveCount} RETROSPECTIVE · ${trader.assumedCount} ASSUMED   |   @centaur_io`,
    88,
    588
  );

  const link = document.createElement("a");
  link.download = `contra-receipt-${trader.handle.replace("@", "")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function downloadDivergencePng(sig: DivergenceSignal): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#0C0C0D";
  ctx.fillRect(0, 0, 1200, 675);

  const accent = sig.crowdingLevel === "EXTREME" ? "#FF4D4D" : "#C8FF00";
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 1200, 44);
  ctx.fillStyle = "#0C0C0D";
  ctx.font = "bold 18px monospace";
  ctx.fillText(
    "CONTRA // SMART MONEY VS CT CROWD DIVERGENCE ALERT  ·  POWERED BY CENTAUR API",
    36,
    29
  );

  ctx.fillStyle = accent;
  ctx.fillRect(56, 84, 1096, 540);
  ctx.fillStyle = "#141416";
  ctx.fillRect(48, 76, 1096, 540);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 76, 1096, 540);

  ctx.fillStyle = "#FAFAFA";
  ctx.font = "bold 64px sans-serif";
  ctx.fillText(`${sig.asset} / USD`, 88, 168);

  ctx.fillStyle = accent;
  ctx.fillRect(790, 108, 314, 72);
  ctx.fillStyle = "#0C0C0D";
  ctx.font = "bold 24px monospace";
  ctx.fillText(`${sig.crowdingLevel} · ${sig.divergenceScore}%`, 816, 152);

  // Split cards
  ctx.fillStyle = "#1C1C20";
  ctx.fillRect(88, 224, 488, 240);
  ctx.fillRect(616, 224, 488, 240);

  ctx.fillStyle = "#9A9AA3";
  ctx.font = "bold 18px monospace";
  ctx.fillText("TOP SHARPE TRADERS (SMART MONEY)", 114, 268);
  ctx.fillStyle = sig.smartMoneyDirection === "LONG" ? "#C8FF00" : "#FF4D4D";
  ctx.font = "bold 54px monospace";
  ctx.fillText(`${sig.smartMoneyDirection} ${sig.smartMoneyPct}%`, 114, 344);
  ctx.fillStyle = "#FAFAFA";
  ctx.font = "600 18px monospace";
  ctx.fillText(`${sig.smartMoneyCount} tracked high-Sharpe positions`, 114, 404);

  ctx.fillStyle = "#9A9AA3";
  ctx.font = "bold 18px monospace";
  ctx.fillText("CT CROWD CONSENSUS", 642, 268);
  ctx.fillStyle = sig.crowdDirection === "LONG" ? "#C8FF00" : "#FF4D4D";
  ctx.font = "bold 54px monospace";
  ctx.fillText(`${sig.crowdDirection} ${sig.crowdPct}%`, 642, 344);
  ctx.fillStyle = "#FAFAFA";
  ctx.font = "600 18px monospace";
  ctx.fillText(`${sig.crowdCount} crowded social positions`, 642, 404);

  ctx.fillStyle = "#C8FF00";
  ctx.font = "bold 24px monospace";
  ctx.fillText(
    `30D FADE EDGE: ${sig.fadeEdge30d >= 0 ? "+" : ""}${sig.fadeEdge30d.toFixed(1)}%   ·   LIVE CALL RATIO: ${sig.liveCallRatio}%`,
    88,
    538
  );

  ctx.fillStyle = "#9A9AA3";
  ctx.font = "600 16px monospace";
  ctx.fillText("Built for Centaur Builder Challenge  ·  @centaur_io", 88, 584);

  const link = document.createElement("a");
  link.download = `contra-divergence-${sig.asset.toLowerCase()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
