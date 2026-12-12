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
      "https://trade-api.gateway.uniswap.org/v1/supported_chains",
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "x-api-key": apiKey,
        },
        next: {
          revalidate: 300,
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
      requestId: data.requestId ?? null,
      chains: data.chains ?? [],
    });
  } catch (error) {
    console.error("Uniswap supported chains error:", error);

    return NextResponse.json(
      {
        source: "Uniswap",
        error: "Não foi possível consultar as redes da Uniswap.",
      },
      { status: 500 }
    );
  }
}
