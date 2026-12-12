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
      "https://trade-api.gateway.uniswap.org/v1/tokens?sort=tvl&limit=100",
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "x-api-key": apiKey,
        },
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
          error: "Erro na API da Uniswap.",
          status: response.status,
          details: data,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      source: "Uniswap",
      status: "online",
      sort: "tvl",
      limit: 100,
      tokens: data.tokens ?? [],
      requestId: data.requestId ?? null,
    });
  } catch (error) {
    console.error("Uniswap API error:", error);

    return NextResponse.json(
      {
        source: "Uniswap",
        error: "Não foi possível consultar a API da Uniswap.",
      },
      { status: 500 }
    );
  }
}
