import { NextResponse } from "next/server";

const UNISWAP_API = "https://api.uniswap.org";

export async function GET() {
  try {
    return NextResponse.json({
      source: "Uniswap",
      status: "online",
      message: "Uniswap Pool Radar conectado.",
      networks: [
        "Ethereum",
        "Arbitrum",
        "Base",
        "Optimism",
        "Polygon",
        "BNB Chain",
        "Avalanche",
      ],
      pools: [],
    });
  } catch (error) {
    console.error("Uniswap API error:", error);

    return NextResponse.json(
      {
        source: "Uniswap",
        status: "error",
        message: "Não foi possível consultar a Uniswap.",
      },
      { status: 500 }
    );
  }
}
