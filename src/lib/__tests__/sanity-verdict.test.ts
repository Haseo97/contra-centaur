import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getSanityVerdict } from "../sanity-verdict.ts";

describe("getSanityVerdict — core decision matrix", () => {
  it("1. Smart consensus & user == smart, crowd opposite -> ALIGNED WITH SMART MONEY (green)", () => {
    const v = getSanityVerdict(
      "SHORT",
      { direction: "SHORT", pct: 82 },
      { direction: "LONG", pct: 89 }
    );
    assert.equal(v.code, "ALIGNED_SMART");
    assert.equal(v.tone, "green");
    assert.equal(v.title, "ALIGNED WITH SMART MONEY (82% TOP SHARPE)");
    assert.equal(v.conjunction, "while");
    assert.equal(
      v.summary,
      "Top Sharpe traders are SHORT 82% while CT Crowd is LONG 89%."
    );
  });

  it("2. Smart consensus & user == smart, crowd same side -> ALIGNED, BUT CROWDED TRADE (yellow)", () => {
    const v = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 100 },
      { direction: "LONG", pct: 100 }
    );
    assert.equal(v.code, "ALIGNED_CROWDED");
    assert.equal(v.tone, "yellow");
    assert.equal(v.title, "ALIGNED, BUT CROWDED TRADE");
    assert.equal(v.conjunction, "and");
    assert.equal(
      v.summary,
      "Top Sharpe traders are LONG 100% and CT Crowd is LONG 100%."
    );
  });

  it("3. Smart consensus & user != smart & user == crowd -> EXIT LIQUIDITY WARNING (red)", () => {
    const v = getSanityVerdict(
      "LONG",
      { direction: "SHORT", pct: 82 },
      { direction: "LONG", pct: 89 }
    );
    assert.equal(v.code, "EXIT_LIQUIDITY_TRAP");
    assert.equal(v.tone, "red");
    assert.equal(v.title, "EXIT LIQUIDITY WARNING · 89% CROWD TRAP");
    assert.equal(v.conjunction, "while");
  });

  it("4. Smart consensus & user != smart, crowd same as smart -> AGAINST SMART MONEY (orange)", () => {
    const v = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 100 },
      { direction: "LONG", pct: 100 }
    );
    assert.equal(v.code, "AGAINST_SMART");
    assert.equal(v.tone, "orange");
    assert.equal(v.title, "AGAINST SMART MONEY (100% TOP SHARPE)");
    assert.equal(v.conjunction, "and");
    assert.equal(
      v.summary,
      "Top Sharpe traders are LONG 100% and CT Crowd is LONG 100%."
    );
  });

  it("5. No smart consensus & crowd consensus == user side -> CROWD TRAP (orange)", () => {
    const v = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 50 },
      { direction: "SHORT", pct: 100 }
    );
    assert.equal(v.code, "CROWD_TRAP");
    assert.equal(v.tone, "orange");
    assert.equal(v.title, "CROWD TRAP · 100% CT CROWD");
    assert.equal(v.smartLabel, "SPLIT");
    assert.equal(v.crowdLabel, "SHORT 100%");
    assert.equal(v.conjunction, "while");
    assert.equal(
      v.summary,
      "Top Sharpe traders are SPLIT while CT Crowd is SHORT 100%."
    );
  });

  it("6. Both have no consensus (<= 50%) -> NO CLEAR SIGNAL (neutral)", () => {
    const v = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 50 },
      { direction: "SHORT", pct: 50 }
    );
    assert.equal(v.code, "NO_CLEAR_SIGNAL");
    assert.equal(v.tone, "neutral");
    assert.equal(v.title, "NO CLEAR SIGNAL");
    assert.equal(v.smartLabel, "SPLIT");
    assert.equal(v.crowdLabel, "SPLIT");
    assert.equal(v.conjunction, "and");
    assert.equal(
      v.summary,
      "Top Sharpe traders are SPLIT and CT Crowd is SPLIT."
    );
  });

  it("Boundary: 50% is SPLIT, 51% is valid consensus", () => {
    const at50 = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 50 },
      { direction: "SHORT", pct: 50 }
    );
    assert.equal(at50.code, "NO_CLEAR_SIGNAL");
    assert.equal(at50.smartLabel, "SPLIT");

    const at51 = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 51 },
      { direction: "SHORT", pct: 51 }
    );
    assert.equal(at51.code, "ALIGNED_SMART");
    assert.equal(at51.tone, "green");
    assert.equal(at51.smartLabel, "LONG 51%");
    assert.equal(at51.crowdLabel, "SHORT 51%");
  });
});

describe("getSanityVerdict — live site repro cases", () => {
  it("NVDA SHORT (Top Sharpe LONG 100%, Crowd LONG 100%) -> AGAINST SMART MONEY, uses 'and'", () => {
    const v = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 100 },
      { direction: "LONG", pct: 100 }
    );
    assert.equal(v.code, "AGAINST_SMART");
    assert.notEqual(v.tone, "green");
    assert.equal(v.title, "AGAINST SMART MONEY (100% TOP SHARPE)");
    assert.equal(
      v.summary,
      "Top Sharpe traders are LONG 100% and CT Crowd is LONG 100%."
    );
  });

  it("SPCX SHORT (Top Sharpe LONG 100%, Crowd LONG 100%) -> AGAINST SMART MONEY", () => {
    const v = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 100 },
      { direction: "LONG", pct: 100 }
    );
    assert.equal(v.code, "AGAINST_SMART");
    assert.equal(v.tone, "orange");
  });

  it("HYPE LONG (Top Sharpe SHORT 100%, Crowd 50% split) -> AGAINST SMART MONEY (NOT 50% crowd trap)", () => {
    const v = getSanityVerdict(
      "LONG",
      { direction: "SHORT", pct: 100 },
      { direction: "LONG", pct: 50 }
    );
    assert.equal(v.code, "AGAINST_SMART");
    assert.equal(v.tone, "orange");
    assert.ok(!v.title.includes("50% CROWD TRAP"));
    assert.equal(v.crowdLabel, "SPLIT");
    assert.equal(
      v.summary,
      "Top Sharpe traders are SHORT 100% while CT Crowd is SPLIT."
    );
  });

  it("ZEC LONG & SHORT (Top Sharpe 50% split, Crowd LONG 67%)", () => {
    const zecLong = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 50 },
      { direction: "LONG", pct: 67 }
    );
    assert.equal(zecLong.code, "CROWD_TRAP");
    assert.equal(zecLong.tone, "orange");
    assert.equal(zecLong.smartLabel, "SPLIT");
    assert.equal(
      zecLong.summary,
      "Top Sharpe traders are SPLIT while CT Crowd is LONG 67%."
    );

    const zecShort = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 50 },
      { direction: "LONG", pct: 67 }
    );
    assert.equal(zecShort.code, "NO_CLEAR_SIGNAL");
    assert.equal(zecShort.tone, "neutral");
    assert.equal(zecShort.smartLabel, "SPLIT");
  });

  it("ANT LONG & SHORT (Top Sharpe 50% split, Crowd SHORT 100%)", () => {
    const antLong = getSanityVerdict(
      "LONG",
      { direction: "LONG", pct: 50 },
      { direction: "SHORT", pct: 100 }
    );
    assert.equal(antLong.code, "NO_CLEAR_SIGNAL");
    assert.equal(antLong.tone, "neutral");
    assert.equal(antLong.smartLabel, "SPLIT");

    const antShort = getSanityVerdict(
      "SHORT",
      { direction: "LONG", pct: 50 },
      { direction: "SHORT", pct: 100 }
    );
    assert.equal(antShort.code, "CROWD_TRAP");
    assert.equal(antShort.tone, "orange");
    assert.equal(antShort.title, "CROWD TRAP · 100% CT CROWD");
  });

  it("QQQ LONG & SHORT (Top Sharpe SHORT 100%, Crowd 50% split)", () => {
    const qqqLong = getSanityVerdict(
      "LONG",
      { direction: "SHORT", pct: 100 },
      { direction: "LONG", pct: 50 }
    );
    assert.equal(qqqLong.code, "AGAINST_SMART");
    assert.equal(qqqLong.tone, "orange");
    assert.equal(qqqLong.crowdLabel, "SPLIT");

    const qqqShort = getSanityVerdict(
      "SHORT",
      { direction: "SHORT", pct: 100 },
      { direction: "LONG", pct: 50 }
    );
    assert.equal(qqqShort.code, "ALIGNED_SMART");
    assert.equal(qqqShort.tone, "green");
    assert.equal(qqqShort.title, "ALIGNED WITH SMART MONEY (100% TOP SHARPE)");
    assert.equal(qqqShort.crowdLabel, "SPLIT");
  });
});
