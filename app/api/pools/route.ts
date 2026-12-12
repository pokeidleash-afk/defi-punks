import { NextResponse } from "next/server";

export async function GET() {
  try {
    const apiKey = process.env.UNISWAP_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          source: "Uniswap",
          error: "UNISWAP_API_KEY não configurada na Vercel.",
        },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://liquidity.api.uniswap.org/lp/pool_info",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({
          protocol: "V3",
          poolParameters: {
            tokenAddressA:
              "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            tokenAddressB:
              "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
            fee: 3000,
          },
          chainId: 1,
        }),
        next: {
          revalidate: 60,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          source: "Uniswap",
          error: "Erro ao consultar a pool.",
          status: response.status,
          details: data,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      source: "Uniswap",
      status: "online",
      network: "Ethereum",
      protocol: "V3",
      pair: "USDC / WETH",
      pool: data.pools ?? [],
      requestId: data.requestId ?? null,
    });
  } catch (error) {
    console.error("Uniswap pool error:", error);

    return NextResponse.json(
      {
        source: "Uniswap",
        error: "Não foi possível consultar a pool.",
      },
      { status: 500 }
    );
  }
}
