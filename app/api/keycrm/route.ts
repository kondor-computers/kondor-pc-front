import { isolated } from "@/lib/isolation";
import { localApi } from "@/lib/localApi";
import { NextRequest, NextResponse } from "next/server";

import { createKeyCrmOrder } from "@/lib/keycrm/server";

export async function POST(req: NextRequest) {
  if (isolated) return localApi("keycrm");
  try {
    const body = await req.json();
    const data = await createKeyCrmOrder(body);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("[api/keycrm]", error);
    return NextResponse.json(
      { error: "Не вдалося створити замовлення в KeyCRM" },
      { status: 500 },
    );
  }
}
