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
    key: "polygon",
    name: "Polygon",
    chainId: 137,
  },
  {
    key: "arc",
    name: "Arc",
    chainId: 5042,
  },
  {
    key: "robinhood",
    name: "Robinhood",
    chainId: 4663,
  },
  {
    key: "hyperevm",
    name: "HyperEVM",
    chainId: 999,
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

async function getProjectXPools() {
  const apiKey = process.env.DEXPAPRIKA_API_KEY;

  const headers: HeadersInit = {
    accept: "application/json",
  };

  if (apiKey) {
    headers["Authorization"] = apiKey;
  }

  const url =
    "https://api.dexpaprika.com/networks/hyperevm/pools/search" +
    "?dex_name=project_x" +
    "&order_by=volume_usd_24h" +
    "&sort=desc" +
    "&limit=50";

  const response = await fetch(url, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      network: "HyperEVM",
      chainId: 999,
      dex: "Project X",
      dexId: "project_x",
      status: "error",
      pools: [],
      errors: [
        {
          message:
            data?.message ||
            data?.error ||
            "Erro ao consultar as pools do Project X.",
        },
      ],
    };
  }

  const pools = Array.isArray(data?.results)
    ? data.results.map((pool: any) => ({
        id: pool.id ?? null,
        network: "HyperEVM",
        chainId: 999,
        dex: "Project X",
        dexId: pool.dex_id ?? "project_x",
        dexName: pool.dex_name ?? "Project X",
        volume24hUsd:
          typeof pool.volume_usd_24h === "number"
            ? pool.volume_usd_24h
            : null,
        liquidityUsd:
          typeof pool.liquidity_usd === "number"
            ? pool.liquidity_usd
            : null,
        transactions24h:
          typeof pool.transactions_24h === "number"
            ? pool.transactions_24h
            : null,
        priceUsd:
          typeof pool.price_usd === "number"
            ? pool.price_usd
            : null,
        fee:
          typeof pool.fee === "number"
            ? pool.fee
            : null,
        createdAt: pool.created_at ?? null,
        tokens: Array.isArray(pool.tokens)
          ? pool.tokens
          : [],
      }))
    : [];

  return {
    network: "HyperEVM",
    chainId: 999,
    dex: "Project X",
    dexId: "project_x",
    status: "online",
    total: pools.length,
    hasNextPage: data?.has_next_page ?? false,
    nextCursor: data?.next_cursor ?? null,
    pools,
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

    const projectX = await getProjectXPools();

    return NextResponse.json({
      source: "The Graph + DexPaprika",

      status: "online",

      summary: {
        ethereum: ethereum.status,
        arbitrum: arbitrum.status,
        base: base.status,
        unichain: unichain.status,
        polygon: polygon.status,
        arc: "pending_source",
        robinhood: "pending_source",
        projectX: projectX.status,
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
          status: "pending_source",
          pools: [],
        },

        {
          network: "Robinhood",
          chainId: 4663,
          status: "pending_source",
          pools: [],
        },

        projectX,
      ],
    });
  } catch (error) {
    console.error("Pool Radar error:", error);

    return NextResponse.json(
      {
        source: "The Graph + DexPaprika",
        status: "error",
        error: "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
