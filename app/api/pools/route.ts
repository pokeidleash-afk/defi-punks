import { NextResponse } from "next/server";

const SUBGRAPHS = {
  ethereum:
    "5zvR82QoaXYFyDEKLZ9t6v9adgnptxYpKpSbxtgVENFV",

  arbitrum:
    "ASutmjBFWbiVV65YKiLZWdjEK9vD5VrEJa4vRgNiGqcx",

  base:
    "VmwKeqb22QsuM4AcCp8qTFg2dW7EXZNg16kGgXu6bBu",

  unichain:
    "57u1SNex2eyQULFpmSfzcpN87Yp3Q7cJeNKNWLAonSNn",

  polygon:
    "3hCPRGf4z88VC5rsBKU5AA9FBBq5nF3jbKJG7VZCbhjm",
};

const NETWORKS = [
  {
    key: "ethereum",
    name: "Ethereum",
    chainId: 1,
  },
  {
    key: "arbitrum",
    name: "Arbitrum",
    chainId: 42161,
  },
  {
    key: "base",
    name: "Base",
    chainId: 8453,
  },
  {
    key: "unichain",
    name: "Unichain",
    chainId: 130,
  },
  {
    key: "arc",
    name: "Arc",
    chainId: 5042,
  },
  {
    key: "polygon",
    name: "Polygon",
    chainId: 137,
  },
  {
    key: "bnb",
    name: "BNB Chain",
    chainId: 56,
  },
];

async function getPools(
  apiKey: string,
  network: string,
  chainId: number,
  subgraphId: string
) {
  const query =
    "{ " +
    "pools(" +
    "first: 50 " +
    "orderBy: totalValueLockedUSD " +
    "orderDirection: desc" +
    ") {" +
    "id " +
    "token0 { id symbol name } " +
    "token1 { id symbol name } " +
    "feeTier " +
    "liquidity " +
    "sqrtPrice " +
    "tick " +
    "volumeUSD " +
    "totalValueLockedUSD " +
    "txCount" +
    "} " +
    "}";

  const response = await fetch(
    "https://gateway.thegraph.com/api/subgraphs/id/" +
      subgraphId,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        query,
      }),
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok || data?.errors) {
    return {
      network,
      chainId,
      status: "error",
      pools: [],
      errors: data?.errors ?? [
        {
          message:
            "Erro ao consultar o subgraph da " +
            network +
            ".",
        },
      ],
    };
  }

  return {
    network,
    chainId,
    status: "online",
    pools:
      data?.data?.pools?.map((pool: any) => ({
        id: pool.id,
        network,
        chainId,
        token0: pool.token0,
        token1: pool.token1,
        feeTier: pool.feeTier,
        liquidity: pool.liquidity,
        sqrtPrice: pool.sqrtPrice,
        tick: pool.tick,
        volumeUSD: pool.volumeUSD,
        totalValueLockedUSD: pool.totalValueLockedUSD,
        txCount: pool.txCount,
      })) ?? [],
    errors: null,
  };
}

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          source: "The Graph",
          protocol: "Uniswap V3",
          status: "error",
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const ethereum = await getPools(
      apiKey,
      "Ethereum",
      1,
      SUBGRAPHS.ethereum
    );

    const arbitrum = await getPools(
      apiKey,
      "Arbitrum",
      42161,
      SUBGRAPHS.arbitrum
    );

    const base = await getPools(
      apiKey,
      "Base",
      8453,
      SUBGRAPHS.base
    );

    const unichain = await getPools(
      apiKey,
      "Unichain",
      130,
      SUBGRAPHS.unichain
    );

    const polygon = await getPools(
      apiKey,
      "Polygon",
      137,
      SUBGRAPHS.polygon
    );

    return NextResponse.json({
      source: "The Graph",
      protocol: "Uniswap V3",

      status: "online",

      summary: {
        ethereum: ethereum.status,
        arbitrum: arbitrum.status,
        base: base.status,
        unichain: unichain.status,
        polygon: polygon.status,
        arc: "pending_subgraph",
        bnb: "pending_subgraph",
      },

      allowedNetworks: NETWORKS,

      networks: [
        ethereum,
        arbitrum,
        base,
        unichain,
        polygon,

        {
          network: "Arc",
          chainId: 5042,
          status: "pending_subgraph",
          pools: [],
        },

        {
          network: "BNB Chain",
          chainId: 56,
          status: "pending_subgraph",
          pools: [],
        },
      ],
    });
  } catch (error) {
    console.error("Uniswap pools error:", error);

    return NextResponse.json(
      {
        source: "The Graph",
        protocol: "Uniswap V3",
        status: "error",
        error: "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
