"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, ShieldCheck, X } from "lucide-react";

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  currentKey: string;
  onSave: (key: string) => void;
  mode: "live" | "demo";
  statusNote: string;
}

export function ApiKeyModal({
  open,
  onClose,
  currentKey,
  onSave,
  mode,
  statusNote,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(currentKey);

  useEffect(() => {
    if (open) setDraft(currentKey);
  }, [open, currentKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface border-2 border-acid shadow-brutal p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-xs uppercase px-2 py-0.5 bg-acid text-obsidian font-bold mb-2">
                  <KeyRound className="w-3.5 h-3.5" />
                  CENTAUR API v2 CONNECTION
                </div>
                <h2 className="text-xl font-bold tracking-tight">
                  Connect Live Centaur Key
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 border-2 border-wire hover:border-acid text-muted hover:text-acid transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-surfaceElevated border-2 border-wire font-mono text-xs text-muted space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    mode === "live" ? "bg-acid" : "bg-amberWarn"
                  }`}
                />
                <span className="text-ink font-semibold uppercase">
                  Status: {mode === "live" ? "LIVE CENTAUR DATA" : "DEMO SNAPSHOT"}
                </span>
              </div>
              <p className="leading-relaxed">{statusNote}</p>
            </div>

            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase text-muted">
                Centaur API Key (`x-api-key`)
              </label>
              <input
                type="password"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="ctr_live_xxxxxxxxxxxxxxxx"
                className="w-full px-3.5 py-2.5 bg-obsidian border-2 border-wire focus:border-acid outline-none font-mono text-sm text-ink transition-colors"
              />
              <p className="text-xs text-muted flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-acid shrink-0" />
                Stored only in your browser session and proxied to{" "}
                <code className="text-ink">api.centaur.io/v2</code>. For permanent
                Vercel deploys, set <code className="text-acid">CENTAUR_API_KEY</code> in
                Vercel Env Vars.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDraft("");
                  onSave("");
                  onClose();
                }}
                className="px-3.5 py-2 font-mono text-xs uppercase border-2 border-wire hover:border-coral hover:text-coral transition-colors"
              >
                Use Env / Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  onSave(draft.trim());
                  onClose();
                }}
                className="px-5 py-2 font-mono text-xs font-bold uppercase bg-acid text-obsidian border-2 border-obsidian shadow-brutal-dark hover:-translate-y-0.5 active:translate-y-0 transition-transform"
              >
                Save & Stream Live →
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
