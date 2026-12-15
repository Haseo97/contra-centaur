import { NextRequest, NextResponse } from "next/server";
import { fetchContraData } from "@/lib/centaur";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const customKey = req.headers.get("x-centaur-key");
  const payload = await fetchContraData(customKey);

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
