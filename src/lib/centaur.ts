import { buildDemoPayload } from "@/lib/demo-data";
import type {
  ContraPayload,
  DivergenceSignal,
  NormalizedPosition,
  ProvenanceType,
  TradeDirection,
  TraderReceipt,
} from "@/types/centaur";

const DEFAULT_BASE_URL = process.env.CENTAUR_API_BASE_URL || "https://api.centaur.io";

interface CentaurPositionRaw {
  id: number | string;
  direction?: string;
  openAt?: string;
  openPrice?: number | null;
  currentPrice?: number | null;
  currentReturnPercentage?: number | null;
  traderId?: number;
  assetId?: number;
  timeBasedPerformances?: {
    "1D"?: { returnPercentage?: number | null };
    "7D"?: { returnPercentage?: number | null };
    "30D"?: { returnPercentage?: number | null };
  } | null;
}

interface CentaurEventRaw {
  id: number | string;
  type?: string;
  direction?: string;
  price?: number | null;
  timeOfEvent?: string;
  assumed?: boolean;
  retrospective?: boolean;
  positionId?: number | string;
  traderId?: number;
  assetId?: number;
  messageId?: string | null;
}

interface CentaurRankingRaw {
  traderId: number;
  rank?: number;
  metricValue?: number;
  eventCount?: number;
  positionCount?: number;
  timeBasedPerformance?: {
    window?: string;
    averageReturnPercentage?: number | null;
    medianReturnPercentage?: number | null;
    winRatePercentage?: number | null;
    sharpeRatio?: number | null;
    positionsCount?: number;
  } | null;
}

interface CentaurTraderRaw {
  id: number;
  name?: string | null;
  slug?: string | null;
  source?: {
    platform?: string | null;
    displayName?: string | null;
    handle?: string | null;
    profileUrl?: string | null;
    audienceCount?: number | null;
  } | null;
}

interface CentaurAssetRaw {
  id: number;
  name?: string | null;
  symbol?: string | null;
  slug?: string | null;
  assetClass?: string | null;
}

interface CentaurFeedRaw {
  id: string;
  writtenAt?: string;
  source?: {
    platform?: string;
    url?: string | null;
    text?: string | null;
    identity?: {
      displayName?: string | null;
      handle?: string | null;
      profileUrl?: string | null;
    } | null;
  } | null;
}

async function fetchCentaurResults<T>(
  path: string,
  apiKey: string
): Promise<{ ok: boolean; status: number; results: T[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`${DEFAULT_BASE_URL}${path}`, {
      method: "GET",
      headers: {
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, status: res.status, results: [] };
    const json = (await res.json()) as { data?: { results?: T[] }; results?: T[] };
    const results = json?.data?.results ?? json?.results ?? [];
    return { ok: true, status: res.status, results: Array.isArray(results) ? results : [] };
  } catch {
    return { ok: false, status: 0, results: [] };
  } finally {
    clearTimeout(timeout);
  }
}

async function batchFetchByIds<T>(
  endpoint: string,
  paramName: string,
  ids: number[],
  apiKey: string
): Promise<T[]> {
  const unique = Array.from(new Set(ids.filter((id) => Number.isFinite(id))));
  if (unique.length === 0) return [];
  const chunkSize = 50;
  const chunks: number[][] = [];
  for (let i = 0; i < unique.length; i += chunkSize) {
    chunks.push(unique.slice(i, i + chunkSize));
  }
  const responses = await Promise.all(
    chunks.map((chunk) =>
      fetchCentaurResults<T>(
        `${endpoint}?${paramName}=${chunk.join(",")}&limit=${chunkSize}`,
        apiKey
      )
    )
  );
  return responses.flatMap((r) => r.results);
}

function normalizeDirection(raw?: string | null): TradeDirection {
  return (raw || "").toLowerCase().includes("short") ? "SHORT" : "LONG";
}

function avg(nums: Array<number | null | undefined>): number {
  const valid = nums.filter((n): n is number => typeof n === "number" && Number.isFinite(n));
  if (valid.length === 0) return 0;
  return Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2));
}

function formatHandle(trader?: CentaurTraderRaw, fallbackId?: number): {
  handle: string;
  name: string;
  profileUrl: string | null;
} {
  const rawHandle = trader?.source?.handle || trader?.slug || trader?.name;
  const cleaned = rawHandle
    ? rawHandle.replace(/^@+/, "").replace(/\s+/g, "_").trim()
    : `trader_${fallbackId ?? 0}`;
  return {
    handle: `@${cleaned}`,
    name: trader?.name || trader?.source?.displayName || cleaned,
    profileUrl: trader?.source?.profileUrl || null,
  };
}

function classifyArchetype(t: {
  liveRatio: number;
  avgReturn1d: number;
  avgReturn30d: number;
  sharpeRatio: number;
  fadeReturn30d: number;
}): string {
  if (t.liveRatio < 55) {
    return `Retrospective Flexer (${100 - t.liveRatio}% Non-Live)`;
  }
  if (t.avgReturn1d > 1.5 && t.avgReturn30d < -5) {
    return "1D Pump → 30D Exit Liquidity";
  }
  if (t.fadeReturn30d >= 15) {
    return `Top Counter-Trade Signal (+${t.fadeReturn30d.toFixed(1)}% Fade)`;
  }
  if (t.sharpeRatio >= 1.2 && t.avgReturn30d >= 5) {
    return "Compound Swing Sniper";
  }
  if (t.sharpeRatio >= 0.7) {
    return "High-Edge Live Caller";
  }
  if (t.sharpeRatio < 0) {
    return "Negative-Sharpe Crowd Caller";
  }
  return "Active Social Trader";
}

export async function fetchContraData(overrideApiKey?: string | null): Promise<ContraPayload> {
  const apiKey = (overrideApiKey || process.env.CENTAUR_API_KEY || "").trim();

  if (!apiKey) {
    return buildDemoPayload(
      "Running in Demo Snapshot Mode — add your CENTAUR_API_KEY in Vercel env or click CONNECT KEY to stream live Centaur v2 data."
    );
  }

  const endpointsUsed: string[] = [];

  // Stage 1: Fetch core live datasets in parallel
  const [openPosRes, histPosRes, sharpeRankRes, activeRankRes, eventsRes, feedRes] =
    await Promise.all([
      fetchCentaurResults<CentaurPositionRaw>("/v2/positions/open?limit=100", apiKey),
      fetchCentaurResults<CentaurPositionRaw>("/v2/positions?limit=100", apiKey),
      fetchCentaurResults<CentaurRankingRaw>(
        "/v2/traders/rankings?metric=sharpe_ratio&limit=100",
        apiKey
      ),
      fetchCentaurResults<CentaurRankingRaw>(
        "/v2/traders/rankings?metric=position_count&limit=100",
        apiKey
      ),
      fetchCentaurResults<CentaurEventRaw>("/v2/events?limit=100", apiKey),
      fetchCentaurResults<CentaurFeedRaw>("/v2/feed?limit=80", apiKey),
    ]);

  if (openPosRes.ok) endpointsUsed.push("GET /v2/positions/open");
  if (histPosRes.ok) endpointsUsed.push("GET /v2/positions");
  if (sharpeRankRes.ok || activeRankRes.ok) endpointsUsed.push("GET /v2/traders/rankings");
  if (eventsRes.ok) endpointsUsed.push("GET /v2/events");
  if (feedRes.ok) endpointsUsed.push("GET /v2/feed");

  if (endpointsUsed.length === 0) {
    const statusHint =
      openPosRes.status === 401 || histPosRes.status === 401
        ? "API key rejected (401 Unauthorized) — check your Centaur API key."
        : "Could not reach api.centaur.io — showing fallback snapshot.";
    return buildDemoPayload(statusHint);
  }

  // Stage 2: Resolve all traderIds & assetIds to real handles and ticker symbols
  const traderIdSet = new Set<number>();
  const assetIdSet = new Set<number>();

  for (const p of [...openPosRes.results, ...histPosRes.results]) {
    if (typeof p.traderId === "number") traderIdSet.add(p.traderId);
    if (typeof p.assetId === "number") assetIdSet.add(p.assetId);
  }
  for (const e of eventsRes.results) {
    if (typeof e.traderId === "number") traderIdSet.add(e.traderId);
    if (typeof e.assetId === "number") assetIdSet.add(e.assetId);
  }
  for (const r of [
    ...sharpeRankRes.results.slice(0, 60),
    ...sharpeRankRes.results.slice(-20),
    ...activeRankRes.results.slice(0, 40),
  ]) {
    if (typeof r.traderId === "number") traderIdSet.add(r.traderId);
  }

  const [tradersMeta, assetsMeta] = await Promise.all([
    batchFetchByIds<CentaurTraderRaw>("/v2/traders", "traderIds", Array.from(traderIdSet), apiKey),
    batchFetchByIds<CentaurAssetRaw>("/v2/assets", "assetIds", Array.from(assetIdSet), apiKey),
  ]);

  if (tradersMeta.length > 0) endpointsUsed.push("GET /v2/traders");
  if (assetsMeta.length > 0) endpointsUsed.push("GET /v2/assets");

  const traderById = new Map<number, CentaurTraderRaw>();
  for (const t of tradersMeta) traderById.set(t.id, t);

  const assetById = new Map<number, CentaurAssetRaw>();
  for (const a of assetsMeta) assetById.set(a.id, a);

  const feedById = new Map<string, CentaurFeedRaw>();
  const feedByHandle = new Map<string, CentaurFeedRaw>();
  for (const f of feedRes.results) {
    feedById.set(f.id, f);
    const h = f.source?.identity?.handle?.toLowerCase();
    if (h && !feedByHandle.has(h)) feedByHandle.set(h, f);
  }

  // Provenance & message lookup from events
  const provenanceByPositionId = new Map<string, { provenance: ProvenanceType; messageId: string | null }>();
  const eventStatsByTraderId = new Map<
    number,
    { live: number; retrospective: number; assumed: number }
  >();

  for (const ev of eventsRes.results) {
    const prov: ProvenanceType = ev.retrospective
      ? "retrospective"
      : ev.assumed
      ? "assumed"
      : "live";

    if (ev.positionId !== undefined && ev.positionId !== null) {
      const pid = String(ev.positionId);
      if (!provenanceByPositionId.has(pid)) {
        provenanceByPositionId.set(pid, { provenance: prov, messageId: ev.messageId ?? null });
      }
    }
    if (typeof ev.traderId === "number") {
      const stats = eventStatsByTraderId.get(ev.traderId) || {
        live: 0,
        retrospective: 0,
        assumed: 0,
      };
      stats[prov] += 1;
      eventStatsByTraderId.set(ev.traderId, stats);
    }
  }

  // Merge rankings by traderId (prefer sharpe_ratio ranking data since it has 30D performance)
  const rankingByTraderId = new Map<number, CentaurRankingRaw>();
  for (const r of activeRankRes.results) {
    rankingByTraderId.set(r.traderId, r);
  }
  for (const r of sharpeRankRes.results) {
    rankingByTraderId.set(r.traderId, r);
  }

  // Normalize positions (open + historical)
  const positionById = new Map<string, NormalizedPosition>();

  const ingestPosition = (raw: CentaurPositionRaw, status: "open" | "closed") => {
    const pid = String(raw.id);
    const traderRaw = typeof raw.traderId === "number" ? traderById.get(raw.traderId) : undefined;
    const assetRaw = typeof raw.assetId === "number" ? assetById.get(raw.assetId) : undefined;
    const { handle, name, profileUrl } = formatHandle(traderRaw, raw.traderId);
    const symbol = (assetRaw?.symbol || assetRaw?.name || `ASSET${raw.assetId ?? ""}`)
      .toUpperCase()
      .slice(0, 10);

    const evInfo = provenanceByPositionId.get(pid);
    const feedItem =
      (evInfo?.messageId ? feedById.get(evInfo.messageId) : undefined) ||
      feedByHandle.get(handle.replace(/^@/, "").toLowerCase());

    const r1 =
      raw.timeBasedPerformances?.["1D"]?.returnPercentage ??
      raw.currentReturnPercentage ??
      null;
    const r7 = raw.timeBasedPerformances?.["7D"]?.returnPercentage ?? null;
    const r30 = raw.timeBasedPerformances?.["30D"]?.returnPercentage ?? null;

    const existing = positionById.get(pid);
    if (existing) {
      // Enrich open position with historical timeBasedPerformances if available
      existing.return1d = existing.return1d ?? r1;
      existing.return7d = existing.return7d ?? r7;
      existing.return30d = existing.return30d ?? r30;
      return;
    }

    positionById.set(pid, {
      id: pid,
      asset: symbol,
      direction: normalizeDirection(raw.direction),
      entryPrice: typeof raw.openPrice === "number" ? Number(raw.openPrice.toFixed(4)) : null,
      openedAt: raw.openAt || new Date().toISOString(),
      status,
      traderHandle: handle,
      traderName: name,
      provenance: evInfo?.provenance ?? "live",
      return1d: typeof r1 === "number" ? Number(r1.toFixed(2)) : null,
      return7d: typeof r7 === "number" ? Number(r7.toFixed(2)) : null,
      return30d: typeof r30 === "number" ? Number(r30.toFixed(2)) : null,
      sourceUrl: feedItem?.source?.url || profileUrl || null,
      excerpt: feedItem?.source?.text || null,
    });
  };

  for (const p of openPosRes.results) ingestPosition(p, "open");
  for (const p of histPosRes.results) ingestPosition(p, "closed");

  const allPositions = Array.from(positionById.values());
  const openPositions = allPositions.filter((p) => p.status === "open");

  if (allPositions.length === 0) {
    return buildDemoPayload(
      "Connected to Centaur API, but no recent positions were returned — showing fallback snapshot."
    );
  }

  // Group positions by traderHandle
  const positionsByHandle = new Map<string, NormalizedPosition[]>();
  const traderIdByHandle = new Map<string, number>();

  for (const [id, t] of traderById.entries()) {
    const { handle } = formatHandle(t, id);
    traderIdByHandle.set(handle.toLowerCase(), id);
  }
  for (const p of allPositions) {
    const k = p.traderHandle.toLowerCase();
    const list = positionsByHandle.get(k) || [];
    list.push(p);
    positionsByHandle.set(k, list);
  }

  // Build Trader Receipts from active traders + top/bottom ranked traders (up to 50 audited)
  const candidateTraderIds = new Set<number>();
  for (const p of openPosRes.results) {
    if (typeof p.traderId === "number") candidateTraderIds.add(p.traderId);
  }
  for (const r of sharpeRankRes.results.slice(0, 35)) {
    candidateTraderIds.add(r.traderId);
  }
  for (const r of sharpeRankRes.results.slice(-20)) {
    candidateTraderIds.add(r.traderId);
  }
  for (const r of activeRankRes.results.slice(0, 25)) {
    candidateTraderIds.add(r.traderId);
  }

  const traders: TraderReceipt[] = Array.from(candidateTraderIds)
    .map((tid) => {
      const tMeta = traderById.get(tid);
      const rank = rankingByTraderId.get(tid);
      const { handle, name } = formatHandle(tMeta, tid);
      const calls = positionsByHandle.get(handle.toLowerCase()) || [];
      const evStats = eventStatsByTraderId.get(tid);

      const liveCount = evStats
        ? evStats.live
        : calls.filter((c) => c.provenance === "live").length;
      const retrospectiveCount = evStats
        ? evStats.retrospective
        : calls.filter((c) => c.provenance === "retrospective").length;
      const assumedCount = evStats
        ? evStats.assumed
        : calls.filter((c) => c.provenance === "assumed").length;

      const provTotal = liveCount + retrospectiveCount + assumedCount;
      const liveRatio = provTotal > 0 ? Math.round((liveCount / provTotal) * 100) : 100;

      const perf = rank?.timeBasedPerformance;
      const avgReturn1d = avg(calls.map((c) => c.return1d));
      const avgReturn7d = calls.some((c) => c.return7d !== null)
        ? avg(calls.map((c) => c.return7d))
        : typeof perf?.medianReturnPercentage === "number"
        ? Number((perf.medianReturnPercentage * 0.45).toFixed(2))
        : avgReturn1d;
      const avgReturn30d =
        typeof perf?.averageReturnPercentage === "number"
          ? Number(perf.averageReturnPercentage.toFixed(2))
          : calls.some((c) => c.return30d !== null)
          ? avg(calls.map((c) => c.return30d))
          : avgReturn7d;

      const winRate =
        typeof perf?.winRatePercentage === "number"
          ? Math.round(perf.winRatePercentage)
          : calls.length > 0
          ? Math.round(
              (calls.filter((c) => (c.return30d ?? c.return7d ?? c.return1d ?? 0) > 0).length /
                calls.length) *
                100
            )
          : 50;

      const sharpeRatio =
        typeof perf?.sharpeRatio === "number"
          ? Number(perf.sharpeRatio.toFixed(2))
          : Number((avgReturn30d / 20).toFixed(2));

      const fadeReturn30d = Number((-avgReturn30d).toFixed(2));
      const totalCalls = Math.max(rank?.positionCount ?? 0, calls.length, 1);

      const credibilityScore = Math.max(
        5,
        Math.min(
          99,
          Math.round(
            liveRatio * 0.4 +
              winRate * 0.35 +
              Math.max(0, Math.min(25, (sharpeRatio + 1) * 8))
          )
        )
      );

      const tier: TraderReceipt["tier"] =
        sharpeRatio >= 0.8 || (winRate >= 58 && avgReturn30d > 0)
          ? "SMART_MONEY"
          : sharpeRatio < 0 || winRate <= 42 || fadeReturn30d >= 10
          ? "FADE_CANDIDATE"
          : "CROWD";

      return {
        handle,
        name,
        sharpeRatio,
        winRate,
        totalCalls,
        liveCount,
        retrospectiveCount,
        assumedCount,
        liveRatio,
        avgReturn1d,
        avgReturn7d,
        avgReturn30d,
        fadeReturn30d,
        credibilityScore,
        tier,
        archetype: classifyArchetype({
          liveRatio,
          avgReturn1d,
          avgReturn30d,
          sharpeRatio,
          fadeReturn30d,
        }),
        recentCalls: calls.slice(0, 6),
      };
    })
    .sort((a, b) => Math.abs(b.sharpeRatio) - Math.abs(a.sharpeRatio) || b.totalCalls - a.totalCalls)
    .slice(0, 50);

  const traderLookup = new Map<string, TraderReceipt>();
  for (const t of traders) traderLookup.set(t.handle.toLowerCase(), t);

  // Group open positions by real Asset Symbol for Smart Money vs Crowd Divergence
  const activePool = openPositions.length > 0 ? openPositions : allPositions;
  const positionsByAsset = new Map<string, NormalizedPosition[]>();
  for (const p of activePool) {
    const list = positionsByAsset.get(p.asset) || [];
    list.push(p);
    positionsByAsset.set(p.asset, list);
  }

  const divergences: DivergenceSignal[] = Array.from(positionsByAsset.entries())
    .filter(([, list]) => list.length >= 2)
    .map(([asset, posList]) => {
      const smartPos: NormalizedPosition[] = [];
      const crowdPos: NormalizedPosition[] = [];

      for (const p of posList) {
        const meta = traderLookup.get(p.traderHandle.toLowerCase());
        if (meta && meta.tier === "SMART_MONEY") {
          smartPos.push(p);
        } else {
          crowdPos.push(p);
        }
      }

      // If all traders on an asset are in one tier, split cleanly without duplicating handles
      if (smartPos.length === 0 && crowdPos.length >= 2) {
        const sorted = [...crowdPos].sort((a, b) => {
          const sa = traderLookup.get(a.traderHandle.toLowerCase())?.sharpeRatio ?? 0;
          const sb = traderLookup.get(b.traderHandle.toLowerCase())?.sharpeRatio ?? 0;
          return sb - sa;
        });
        const cut = Math.max(1, Math.floor(sorted.length / 2));
        smartPos.push(...sorted.slice(0, cut));
        crowdPos.splice(0, crowdPos.length, ...sorted.slice(cut));
      } else if (crowdPos.length === 0 && smartPos.length >= 2) {
        const cut = Math.max(1, Math.floor(smartPos.length / 2));
        crowdPos.push(...smartPos.slice(cut));
        smartPos.splice(cut);
      }

      const calcBias = (list: NormalizedPosition[]) => {
        if (list.length === 0) return { dir: "LONG" as TradeDirection, pct: 50 };
        const longs = list.filter((x) => x.direction === "LONG").length;
        const longPct = Math.round((longs / list.length) * 100);
        return longPct >= 50
          ? { dir: "LONG" as TradeDirection, pct: longPct }
          : { dir: "SHORT" as TradeDirection, pct: 100 - longPct };
      };

      const smartBias = calcBias(smartPos);
      const crowdBias = calcBias(crowdPos);
      const isDivergent = smartBias.dir !== crowdBias.dir;

      const divergenceScore = isDivergent
        ? Math.min(99, Math.round((smartBias.pct + crowdBias.pct) / 2))
        : Math.max(8, Math.round(Math.abs(smartBias.pct - crowdBias.pct)));

      const crowdingLevel: DivergenceSignal["crowdingLevel"] = !isDivergent
        ? "ALIGNED"
        : divergenceScore >= 75
        ? "EXTREME"
        : divergenceScore >= 60
        ? "HIGH"
        : "MODERATE";

      const crowdAvg30 = avg(
        crowdPos.map((p) => {
          const meta = traderLookup.get(p.traderHandle.toLowerCase());
          return p.return30d ?? meta?.avgReturn30d ?? p.return1d;
        })
      );
      const fadeEdge30d = Number((-crowdAvg30).toFixed(1));
      const liveCallRatio =
        posList.length > 0
          ? Math.round((posList.filter((p) => p.provenance === "live").length / posList.length) * 100)
          : 100;

      const toVoice = (p: NormalizedPosition) => {
        const meta = traderLookup.get(p.traderHandle.toLowerCase());
        return {
          handle: p.traderHandle,
          direction: p.direction,
          sharpe: meta?.sharpeRatio ?? 0,
          winRate: meta?.winRate ?? 50,
          entryPrice: p.entryPrice,
          sourceUrl: p.sourceUrl,
          excerpt: p.excerpt,
          provenance: p.provenance,
        };
      };

      return {
        asset,
        divergenceScore,
        crowdingLevel,
        smartMoneyDirection: smartBias.dir,
        smartMoneyPct: smartBias.pct,
        smartMoneyCount: smartPos.length,
        crowdDirection: crowdBias.dir,
        crowdPct: crowdBias.pct,
        crowdCount: crowdPos.length,
        isDivergent,
        fadeEdge30d,
        liveCallRatio,
        smartMoneyVoices: smartPos.slice(0, 3).map(toVoice),
        crowdVoices: crowdPos.slice(0, 3).map(toVoice),
      };
    })
    .sort((a, b) => b.divergenceScore - a.divergenceScore || b.crowdCount - a.crowdCount)
    .slice(0, 10);

  const avgLiveRatio =
    traders.length > 0
      ? Math.round(traders.reduce((acc, t) => acc + t.liveRatio, 0) / traders.length)
      : 100;
  const bestFadeRoi30d = traders.reduce((max, t) => Math.max(max, t.fadeReturn30d), 0);

  const tickerItems = divergences.slice(0, 6).map((d) => ({
    asset: d.asset,
    label: d.isDivergent
      ? `${d.crowdingLevel} DIVERGENCE · SMART ${d.smartMoneyDirection} ${d.smartMoneyPct}% vs CROWD ${d.crowdDirection} ${d.crowdPct}%`
      : `CONSENSUS ALIGNED · SMART ${d.smartMoneyDirection} ${d.smartMoneyPct}% · CROWD ${d.crowdDirection} ${d.crowdPct}%`,
    delta: `${d.fadeEdge30d >= 0 ? "+" : ""}${d.fadeEdge30d.toFixed(1)}% FADE`,
    tone: (d.crowdingLevel === "EXTREME"
      ? "coral"
      : d.isDivergent
      ? "acid"
      : "amber") as "acid" | "coral" | "amber",
  }));

  return {
    mode: "live",
    statusNote: `Connected live to Centaur API v2 (${endpointsUsed.length} endpoints active).`,
    fetchedAt: new Date().toISOString(),
    endpointsUsed,
    summary: {
      trackedAssets: divergences.length,
      trackedTraders: traders.length,
      activePositions: activePool.length,
      extremeDivergences: divergences.filter((d) => d.crowdingLevel === "EXTREME").length,
      avgLiveRatio,
      bestFadeRoi30d: Number(bestFadeRoi30d.toFixed(1)),
    },
    divergences,
    traders,
    tickerItems,
  };
}
