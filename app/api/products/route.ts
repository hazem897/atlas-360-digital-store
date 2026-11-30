import { NextResponse } from "next/server";
import { products, sportFamilies } from "@/lib/catalog";

export function GET() {
  return NextResponse.json({
    products,
    families: sportFamilies,
    currency: "EUR",
  });
}
