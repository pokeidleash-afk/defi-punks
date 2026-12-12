import { NextResponse } from "next/server";

const SUBGRAPH_ID =
  "4cKy6QQMc5tpfdx8yxfYeb9TLZmgLQe44ddW1G7NwkA6";

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          source: "The Graph",
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const query = `
      {
        liquidityPools(
          first: 10
          orderBy: totalValueLockedUSD
          orderDirection: desc
        ) {
          id
          name
          symbol
          totalValueLockedUSD
          totalLiquidityUSD
          cumulativeVolumeUSD
          cumulativeSwapCount
          lastUpdateTimestamp
          inputTokens {
            id
            symbol
            name
          }
        }
      }
    `;

    const response = await fetch(
      "https://gateway.thegraph.com/api/subgraphs/id/" +
        SUBGRAPH_ID,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          query,
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json({
      source: "The Graph",
      protocol: "Uniswap V3",
      network: "Ethereum",
      status: response.ok ? "online" : "error",
      pools: data?.data?.liquidityPools ?? [],
      errors: data?.errors ?? null,
    });
  } catch (error) {
    console.error("The Graph Uniswap error:", error);

    return NextResponse.json(
      {
        source: "The Graph",
        error: "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
