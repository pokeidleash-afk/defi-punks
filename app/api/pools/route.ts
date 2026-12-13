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
  { key: "ethereum", name: "Ethereum", chainId: 1 },
  { key: "arbitrum", name: "Arbitrum", chainId: 42161 },
  { key: "base", name: "Base", chainId: 8453 },
  { key: "unichain", name: "Unichain", chainId: 130 },
  { key: "polygon", name: "Polygon", chainId: 137 },
  { key: "arc", name: "Arc", chainId: 5042 },
  { key: "robinhood", name: "Robinhood", chainId: 4663 },
  { key: "hyperevm", name: "HyperEVM", chainId: 999 },
  { key: "solana", name: "Solana", chainId: 101 },
];

const XSTOCK_SYMBOLS = new Set([
  "SPYx",
  "QQQx",
  "NVDAx",
  "TSLAx",
  "MSTRx",
  "CRCLx",
  "SPCXx",
  "AAPLx",
  "AMZNx",
  "GOOGLx",
  "METAx",
  "MSFTx",
  "COINx",
  "HOODx",
  "NFLXx",
  "PLTRx",
  "AVGOx",
  "BRK.Bx",
  "GLDx",
  "IBITx",
]);

function isXStockSymbol(symbol: unknown) {
  if (!symbol) return false;

  const value = String(symbol);

  return (
    XSTOCK_SYMBOLS.has(value) ||
    XSTOCK_SYMBOLS.has(value.toUpperCase()) ||
    value.endsWith("x")
  );
}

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
    "txCount " +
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
        dex: "Uniswap V3",
        token0: pool.token0,
        token1: pool.token1,
        feeTier: pool.feeTier,
        liquidity: pool.liquidity,
        sqrtPrice: pool.sqrtPrice,
        tick: pool.tick,
        volumeUSD: pool.volumeUSD,
        totalValueLockedUSD:
          pool.totalValueLockedUSD,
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

async function getRaydiumPools() {
  const url =
    "https://api-v3.raydium.io/pools/info/list" +
    "?poolType=all" +
    "&poolSortField=liquidity" +
    "&sortType=desc" +
    "&pageSize=100" +
    "&page=1";

  const response = await fetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || data?.success === false) {
    return {
      network: "Solana",
      chainId: 101,
      dex: "Raydium",
      status: "error",
      pools: [],
      xStocks: [],
      errors: [
        {
          message:
            data?.msg ||
            "Erro ao consultar as pools da Raydium.",
        },
      ],
    };
  }

  const rawPools = Array.isArray(data?.data?.data)
    ? data.data.data
    : [];

  const pools = rawPools.map((pool: any) => {
    const token0 = {
      id:
        pool.mintA?.address ??
        pool.mintA ??
        null,
      symbol:
        pool.mintA?.symbol ??
        null,
      name:
        pool.mintA?.name ??
        null,
    };

    const token1 = {
      id:
        pool.mintB?.address ??
        pool.mintB ??
        null,
      symbol:
        pool.mintB?.symbol ??
        null,
      name:
        pool.mintB?.name ??
        null,
    };

    const xStock =
      isXStockSymbol(token0.symbol) ||
      isXStockSymbol(token1.symbol);

    return {
      id:
        pool.id ??
        pool.poolId ??
        pool.lpMint ??
        null,

      network: "Solana",
      chainId: 101,

      dex: "Raydium",

      type:
        pool.type ??
        pool.poolType ??
        null,

      token0,
      token1,

      liquidityUsd:
        typeof pool.tvl === "number"
          ? pool.tvl
          : typeof pool.tvlUsd === "number"
          ? pool.tvlUsd
          : null,

      volume24hUsd:
        typeof pool.day?.volume === "number"
          ? pool.day.volume
          : typeof pool.volume24h === "number"
          ? pool.volume24h
          : null,

      fees24hUsd:
        typeof pool.day?.volumeFee === "number"
          ? pool.day.volumeFee
          : typeof pool.day?.fees === "number"
          ? pool.day.fees
          : null,

      fee:
        typeof pool.feeRate === "number"
          ? pool.feeRate
          : null,

      apr:
        typeof pool.day?.apr === "number"
          ? pool.day.apr
          : typeof pool.apr24h === "number"
          ? pool.apr24h
          : null,

      category: xStock
        ? "xStocks"
        : "General",

      isXStock: xStock,
    };
  });

  const xStocks = pools.filter(
    (pool: any) => pool.isXStock === true
  );

  return {
    network: "Solana",
    chainId: 101,
    dex: "Raydium",
    status: "online",
    total: pools.length,
    xStocksTotal: xStocks.length,
    pools,
    xStocks,
    errors: null,
  };
}

async function getMeteoraPools() {
  const url =
    "https://dlmm.datapi.meteora.ag/pools" +
    "?page=1" +
    "&limit=100";

  const response = await fetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      network: "Solana",
      chainId: 101,
      dex: "Meteora",
      status: "error",
      pools: [],
      xStocks: [],
      errors: [
        {
          message:
            data?.message ||
            data?.error ||
            "Erro ao consultar as pools da Meteora.",
        },
      ],
    };
  }

  const rawPools = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.pools)
    ? data.pools
    : [];

  const pools = rawPools.map((pool: any) => {
    const token0 = {
      id:
        pool.token_x?.address ??
        pool.tokenX?.address ??
        pool.token_x ??
        pool.tokenX ??
        pool.mint_x ??
        null,

      symbol:
        pool.token_x?.symbol ??
        pool.tokenX?.symbol ??
        null,

      name:
        pool.token_x?.name ??
        pool.tokenX?.name ??
        null,
    };

    const token1 = {
      id:
        pool.token_y?.address ??
        pool.tokenY?.address ??
        pool.token_y ??
        pool.tokenY ??
        pool.mint_y ??
        null,

      symbol:
        pool.token_y?.symbol ??
        pool.tokenY?.symbol ??
        null,

      name:
        pool.token_y?.name ??
        pool.tokenY?.name ??
        null,
    };

    const xStock =
      isXStockSymbol(token0.symbol) ||
      isXStockSymbol(token1.symbol);

    return {
      id:
        pool.address ??
        pool.pool_address ??
        pool.poolAddress ??
        pool.id ??
        null,

      network: "Solana",
      chainId: 101,

      dex: "Meteora",

      type:
        pool.pool_type ??
        pool.poolType ??
        "DLMM",

      token0,
      token1,

      liquidityUsd:
        Number(
          pool.liquidity ??
          pool.liquidity_usd ??
          pool.liquidityUsd ??
          0
        ) || null,

      volume24hUsd:
        Number(
          pool.trade_volume_24h ??
          pool.volume_24h ??
          pool.volume24h ??
          pool.volume_usd_24h ??
          0
        ) || null,

      fees24hUsd:
        Number(
          pool.fees_24h ??
          pool.fees24h ??
          pool.fee_24h ??
          0
        ) || null,

      fee:
        Number(
          pool.total_fee_rate ??
          pool.fee_rate ??
          pool.feeRate ??
          0
        ) || null,

      category: xStock
        ? "xStocks"
        : "General",

      isXStock: xStock,
    };
  });

  const xStocks = pools.filter(
    (pool: any) => pool.isXStock === true
  );

  return {
    network: "Solana",
    chainId: 101,
    dex: "Meteora",
    status: "online",
    total: pools.length,
    xStocksTotal: xStocks.length,
    pools,
    xStocks,
    errors: null,
  };
}

async function getOrcaPools() {
  const url =
    "https://api.orca.so/v2/solana/pools" +
    "?limit=100";

  const response = await fetch(url, {
    method: "GET",
    headers: {
      accept: "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      network: "Solana",
      chainId: 101,
      dex: "Orca",
      status: "error",
      pools: [],
      xStocks: [],
      errors: [
        {
          message:
            data?.message ||
            data?.error ||
            "Erro ao consultar as pools da Orca.",
        },
      ],
    };
  }

  const rawPools = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.pools)
    ? data.pools
    : [];

  const pools = rawPools.map((pool: any) => {
    const token0 =
      pool.tokenA ??
      pool.token_a ??
      pool.token0 ??
      {};

    const token1 =
      pool.tokenB ??
      pool.token_b ??
      pool.token1 ??
      {};

    const token0Data = {
      id:
        token0.mint ??
        token0.address ??
        token0.id ??
        null,

      symbol:
        token0.symbol ??
        null,

      name:
        token0.name ??
        null,
    };

    const token1Data = {
      id:
        token1.mint ??
        token1.address ??
        token1.id ??
        null,

      symbol:
        token1.symbol ??
        null,

      name:
        token1.name ??
        null,
    };

    const xStock =
      isXStockSymbol(token0Data.symbol) ||
      isXStockSymbol(token1Data.symbol);

    return {
      id:
        pool.address ??
        pool.poolAddress ??
        pool.id ??
        null,

      network: "Solana",
      chainId: 101,

      dex: "Orca",

      type:
        pool.type ??
        pool.poolType ??
        "Whirlpool",

      token0: token0Data,
      token1: token1Data,

      fee:
        Number(
          pool.feeRate ??
          pool.fee_rate ??
          pool.feeTier ??
          0
        ) || null,

      liquidityUsd:
        Number(
          pool.tvlUsdc ??
          pool.tvlUSD ??
          pool.tvl ??
          pool.liquidityUsd ??
          0
        ) || null,

      volume24hUsd:
        Number(
          pool.volume24hUsdc ??
          pool.volume24hUsd ??
          pool.volume24h ??
          0
        ) || null,

      fees24hUsd:
        Number(
          pool.fees24hUsdc ??
          pool.fees24hUsd ??
          pool.fees24h ??
          0
        ) || null,

      category: xStock
        ? "xStocks"
        : "General",

      isXStock: xStock,
    };
  });

  const xStocks = pools.filter(
    (pool: any) => pool.isXStock === true
  );

  return {
    network: "Solana",
    chainId: 101,
    dex: "Orca",
    status: "online",
    total: pools.length,
    xStocksTotal: xStocks.length,
    pools,
    xStocks,
    errors: null,
  };
}

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          source:
            "The Graph + DexPaprika + Raydium + Meteora + Orca",
          status: "error",
          error:
            "THE_GRAPH_API_KEY não configurada.",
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

    const raydium = await getRaydiumPools();

    const meteora = await getMeteoraPools();

    const orca = await getOrcaPools();

    return NextResponse.json({
      source:
        "The Graph + DexPaprika + Raydium + Meteora + Orca",

      status: "online",

      summary: {
        ethereum: ethereum.status,
        arbitrum: arbitrum.status,
        base: base.status,
        unichain: unichain.status,
        polygon: polygon.status,

        projectX: projectX.status,

        raydium: raydium.status,
        raydiumXStocks:
          raydium.status === "online"
            ? raydium.xStocksTotal
            : 0,

        meteora: meteora.status,
        meteoraXStocks:
          meteora.status === "online"
            ? meteora.xStocksTotal
            : 0,

        orca: orca.status,
        orcaXStocks:
          orca.status === "online"
            ? orca.xStocksTotal
            : 0,

        arc: "pending_source",
        robinhood: "pending_source",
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

        raydium,

        meteora,

        orca,
      ],
    });
  } catch (error) {
    console.error("Pool Radar error:", error);

    return NextResponse.json(
      {
        source:
          "The Graph + DexPaprika + Raydium + Meteora + Orca",
        status: "error",
        error:
          "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
