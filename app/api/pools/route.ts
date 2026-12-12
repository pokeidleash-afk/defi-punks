import { NextResponse } from "next/server";

const SUBGRAPHS = {
  ethereum:
    "5zvR82QoaXYFyDEKLZ9t6v9adgnptxYpKpSbxtgVENFV",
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

async function getEthereumPools(apiKey: string) {
  const query = `
    {
      pools(
        first: 50
        orderBy: totalValueLockedUSD
        orderDirection: desc
      ) {
        id
        token0 {
          id
          symbol
          name
        }
        token1 {
          id
          symbol
          name
        }
        feeTier
        liquidity
        sqrtPrice
        tick
        volumeUSD
        totalValueLockedUSD
        txCount
      }
    }
  `;

  const response = await fetch(
    "https://gateway.thegraph.com/api/subgraphs/id/" +
      SUBGRAPHS.ethereum,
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

  if (!response.ok || data?.errors) {
    return {
      network: "Ethereum",
      chainId: 1,
      status: "error",
      pools: [],
      errors: data?.errors ?? [
        {
          message: "Erro ao consultar o subgraph da Ethereum.",
        },
      ],
    };
  }

  return {
    network: "Ethereum",
    chainId: 1,
    status: "online",
    pools:
      data?.data?.pools?.map((pool: any) => ({
        id: pool.id,
        network: "Ethereum",
        chainId: 1,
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
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const ethereum = await getEthereumPools(apiKey);

    return NextResponse.json({
      source: "The Graph",
      protocol: "Uniswap V3",
      allowedNetworks: NETWORKS,
      networks: [
        ethereum,
        {
          network: "Arbitrum",
          chainId: 42161,
          status: "pending_subgraph",
          pools: [],
        },
        {
          network: "Base",
          chainId: 8453,
          status: "pending_subgraph",
          pools: [],
        },
        {
          network: "Unichain",
          chainId: 130,
          status: "pending_subgraph",
          pools: [],
        },
        {
          network: "Arc",
          chainId: 5042,
          status: "pending_subgraph",
          pools: [],
        },
        {
          network: "Polygon",
          chainId: 137,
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
        error: "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
