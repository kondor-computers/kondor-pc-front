import { isolated } from "@/lib/isolation";
import { localApi } from "@/lib/localApi";
import { NextResponse } from "next/server";

import { fetchMonopayPubKey } from "@/lib/monopay/server";

export async function GET() {
  if (isolated) return localApi("monopay/pubkey");
  try {
    const pubkey = await fetchMonopayPubKey();
    return NextResponse.json({ pubkey });
  } catch (error) {
    console.error("[monopay/pubkey]", error);
    return NextResponse.json(
      { error: "Не вдалося отримати публічний ключ" },
      { status: 500 },
    );
  }
}
