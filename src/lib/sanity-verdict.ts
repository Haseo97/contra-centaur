import type { TradeDirection } from "../types/centaur";

export type SanityTone = "green" | "yellow" | "orange" | "red" | "neutral";

export type SanityCode =
  | "ALIGNED_SMART"
  | "ALIGNED_CROWDED"
  | "EXIT_LIQUIDITY_TRAP"
  | "AGAINST_SMART"
  | "CROWD_TRAP"
  | "NO_CLEAR_SIGNAL";

export interface CohortConsensus {
  direction: TradeDirection;
  pct: number;
}

export interface SanityVerdict {
  code: SanityCode;
  tone: SanityTone;
  title: string;
  smartLabel: string;
  crowdLabel: string;
  conjunction: "and" | "while";
  summary: string;
}

/**
 * Pure Pre-Trade Sanity Check verdict engine.
 * A cohort only has a valid consensus when its majority is strictly > 50%.
 */
export function getSanityVerdict(
  userSide: TradeDirection,
  smart: CohortConsensus,
  crowd: CohortConsensus
): SanityVerdict {
  const hasSmart = smart.pct > 50;
  const hasCrowd = crowd.pct > 50;

  const smartLabel = hasSmart ? `${smart.direction} ${smart.pct}%` : "SPLIT";
  const crowdLabel = hasCrowd ? `${crowd.direction} ${crowd.pct}%` : "SPLIT";

  const sameDirection =
    (hasSmart && hasCrowd && smart.direction === crowd.direction) ||
    (!hasSmart && !hasCrowd);
  const conjunction: "and" | "while" = sameDirection ? "and" : "while";
  const summary = `Top Sharpe traders are ${smartLabel} ${conjunction} CT Crowd is ${crowdLabel}.`;

  // 1. Smart consensus exists & user aligns with Smart Money
  if (hasSmart && userSide === smart.direction) {
    if (hasCrowd && crowd.direction === userSide) {
      return {
        code: "ALIGNED_CROWDED",
        tone: "yellow",
        title: "ALIGNED, BUT CROWDED TRADE",
        smartLabel,
        crowdLabel,
        conjunction,
        summary,
      };
    }
    return {
      code: "ALIGNED_SMART",
      tone: "green",
      title: `ALIGNED WITH SMART MONEY (${smart.pct}% TOP SHARPE)`,
      smartLabel,
      crowdLabel,
      conjunction,
      summary,
    };
  }

  // 2. Smart consensus exists & user goes against Smart Money
  if (hasSmart && userSide !== smart.direction) {
    if (hasCrowd && crowd.direction === userSide) {
      return {
        code: "EXIT_LIQUIDITY_TRAP",
        tone: "red",
        title: `EXIT LIQUIDITY WARNING · ${crowd.pct}% CROWD TRAP`,
        smartLabel,
        crowdLabel,
        conjunction,
        summary,
      };
    }
    return {
      code: "AGAINST_SMART",
      tone: "orange",
      title: `AGAINST SMART MONEY (${smart.pct}% TOP SHARPE)`,
      smartLabel,
      crowdLabel,
      conjunction,
      summary,
    };
  }

  // 3. No smart consensus & crowd consensus matches user's side
  if (!hasSmart && hasCrowd && crowd.direction === userSide) {
    return {
      code: "CROWD_TRAP",
      tone: "orange",
      title: `CROWD TRAP · ${crowd.pct}% CT CROWD`,
      smartLabel,
      crowdLabel,
      conjunction,
      summary,
    };
  }

  // 4. Both have no consensus (or no actionable signal)
  return {
    code: "NO_CLEAR_SIGNAL",
    tone: "neutral",
    title: "NO CLEAR SIGNAL",
    smartLabel,
    crowdLabel,
    conjunction,
    summary,
  };
}
