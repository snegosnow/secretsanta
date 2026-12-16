import { NextResponse } from "next/server";

import { searchGiftImage, type GiftImageResult } from "@/lib/images/unsplash";

export interface GiftImageApiResponse {
  image: GiftImageResult | null;
}

export async function GET(request: Request): Promise<NextResponse<GiftImageApiResponse>> {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const image = await searchGiftImage(query, request.signal);
  return NextResponse.json({ image });
}
