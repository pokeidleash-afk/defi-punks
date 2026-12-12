import { NextResponse } from "next/server";

const SUBGRAPH_ID =
  "4cKy6QQMc5tpfdx8yxfYeb9TLZmgLQe44ddW1G7NwkA6";

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const query = `
      {
        liquidityPools(
          first: 1
          orderBy: totalValueLockedUSD
          orderDirection: desc
        ) {
          id
          name
          symbol
          totalValueLockedUSD
          cumulativeVolumeUSD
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
        body: JSON.stringify({ query }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    const graphPool = data?.data?.liquidityPools?.[0];

    return NextResponse.json({
      source: "The Graph",
      graphPool,
      errors: data?.errors ?? null,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Erro ao consultar o The Graph.",
      },
      { status: 500 }
    );
  }
}
