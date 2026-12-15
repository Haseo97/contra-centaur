export type TradeDirection = "LONG" | "SHORT";
export type ProvenanceType = "live" | "retrospective" | "assumed";

export interface NormalizedPosition {
  id: string;
  asset: string;
  direction: TradeDirection;
  entryPrice: number | null;
  openedAt: string;
  status: "open" | "closed";
  traderHandle: string;
  traderName: string;
  provenance: ProvenanceType;
  return1d: number | null;
  return7d: number | null;
  return30d: number | null;
  sourceUrl: string | null;
  excerpt: string | null;
}

export interface TraderReceipt {
  handle: string;
  name: string;
  sharpeRatio: number;
  winRate: number; // 0-100
  totalCalls: number;
  liveCount: number;
  retrospectiveCount: number;
  assumedCount: number;
  liveRatio: number; // 0-100
  avgReturn1d: number;
  avgReturn7d: number;
  avgReturn30d: number;
  fadeReturn30d: number;
  credibilityScore: number; // 0-100
  tier: "SMART_MONEY" | "CROWD" | "FADE_CANDIDATE";
  archetype: string;
  recentCalls: NormalizedPosition[];
}

export interface DivergenceSignal {
  asset: string;
  divergenceScore: number; // 0-100
  crowdingLevel: "EXTREME" | "HIGH" | "MODERATE" | "ALIGNED";
  smartMoneyDirection: TradeDirection;
  smartMoneyPct: number; // 0-100
  smartMoneyCount: number;
  crowdDirection: TradeDirection;
  crowdPct: number; // 0-100
  crowdCount: number;
  isDivergent: boolean;
  fadeEdge30d: number;
  liveCallRatio: number;
  smartMoneyVoices: Array<{
    handle: string;
    direction: TradeDirection;
    sharpe: number;
    winRate: number;
    entryPrice: number | null;
    sourceUrl: string | null;
    excerpt: string | null;
    provenance: ProvenanceType;
  }>;
  crowdVoices: Array<{
    handle: string;
    direction: TradeDirection;
    sharpe: number;
    winRate: number;
    entryPrice: number | null;
    sourceUrl: string | null;
    excerpt: string | null;
    provenance: ProvenanceType;
  }>;
}

export interface ContraPayload {
  mode: "live" | "demo";
  statusNote: string;
  fetchedAt: string;
  endpointsUsed: string[];
  summary: {
    trackedAssets: number;
    trackedTraders: number;
    activePositions: number;
    extremeDivergences: number;
    avgLiveRatio: number;
    bestFadeRoi30d: number;
  };
  divergences: DivergenceSignal[];
  traders: TraderReceipt[];
  tickerItems: Array<{
    asset: string;
    label: string;
    delta: string;
    tone: "acid" | "coral" | "amber";
  }>;
}
