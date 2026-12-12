import { NextResponse } from "next/server";

export async function GET() {
  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true",
      {
        headers: {
          accept: "application/json",
        },
        next: {
          revalidate: 60,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`CoinGecko error: ${response.status}`);
    }

    const data = await response.json();

    return NextResponse.json({
      source: "coingecko",
      updatedAt: new Date().toISOString(),
      assets: [
        {
          id: "bitcoin",
          symbol: "BTC",
          name: "Bitcoin",
          priceUsd: data.bitcoin?.usd ?? null,
          change24h: data.bitcoin?.usd_24h_change ?? null,
        },
        {
          id: "ethereum",
          symbol: "ETH",
          name: "Ethereum",
          priceUsd: data.ethereum?.usd ?? null,
          change24h: data.ethereum?.usd_24h_change ?? null,
        },
        {
          id: "solana",
          symbol: "SOL",
          name: "Solana",
          priceUsd: data.solana?.usd ?? null,
          change24h: data.solana?.usd_24h_change ?? null,
        },
      ],
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: "coingecko",
        error: "Não foi possível consultar a CoinGecko.",
      },
      { status: 500 }
    );
  }
}
