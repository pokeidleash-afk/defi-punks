import { NextResponse } from "next/server";

const SUBGRAPHS = {
  ethereum: "5zvR82QoaXYFyDEKLZ9t6v9adgnptxYpKpSbxtgVENFV",
  arbitrum: "ASutmjBFWbiVV65YKiLZWdjEK9vD5VrEJa4vRgNiGqcx",
  base: "VmwKeqb22QsuM4AcCp8qTFg2dW7EXZNg16kGgXu6bBu",
  unichain: "57u1SNex2eyQULFpmSfzcpN87Yp3Q7cJeNKNWLAonSNn",
  polygon: "3hCPRGf4z88VC5rsBKU5AA9FBBq5nF3jbKJG7VZCbhjm",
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
  "SPYX",
  "QQQX",
  "NVDAX",
  "TSLAX",
  "MSTRX",
  "CRCLX",
  "SPCXX",
  "AAPLX",
  "AMZNX",
  "GOOGLX",
  "METAX",
  "MSFTX",
  "COINX",
  "HOODX",
  "NFLXX",
  "PLTRX",
  "AVGOX",
  "BRK.BX",
  "GLDX",
  "IBITX",
]);

function isXStock(symbol: any) {
  if (!symbol) return false;

  const value = String(symbol).toUpperCase();

  return XSTOCK_SYMBOLS.has(value) || value.endsWith("X");
}

function errorResult(
  network: string,
  chainId: number,
  dex: string,
  message: string
) {
  return {
    network,
    chainId,
    dex,
    status: "error",
    pools: [],
    xStocks: [],
    xStocksTotal: 0,
    errors: [{ message }],
  };
}

async function getUniswapPools(
  apiKey: string,
  network: string,
  chainId: number,
  subgraphId: string
) {
  const query = `{
    pools(first: 50, orderBy: totalValueLockedUSD, orderDirection: desc) {
      id
      token0 { id symbol name }
      token1 { id symbol name }
      feeTier
      liquidity
      sqrtPrice
      tick
      volumeUSD
      totalValueLockedUSD
      txCount
    }
  }`;

  try {
    const response = await fetch(
      "https://gateway.thegraph.com/api/subgraphs/id/" + subgraphId,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + apiKey,
        },
        body: JSON.stringify({ query }),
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
        errors: data?.errors ?? [{ message: "Erro no The Graph." }],
      };
    }

    return {
      network,
      chainId,
      dex: "Uniswap V3",
      status: "online",
      pools: (data?.data?.pools ?? []).map((pool: any) => ({
        ...pool,
        network,
        chainId,
        dex: "Uniswap V3",
      })),
      errors: null,
    };
  } catch {
    return {
      network,
      chainId,
      status: "error",
      pools: [],
      errors: [{ message: "Falha de conexão com The Graph." }],
    };
  }
}

async function getDexPaprikaPools(
  network: string,
  chainId: number,
  dexName: string
) {
  const apiKey = process.env.DEXPAPRIKA_API_KEY;

  try {
    const url =
      `https://api.dexpaprika.com/networks/${network}/pools/search` +
      `?dex_name=${dexName}&order_by=volume_usd_24h&sort=desc&limit=100`;

    const headers: HeadersInit = {
      accept: "application/json",
    };

    if (apiKey) {
      headers.Authorization = apiKey;
    }

    const response = await fetch(url, {
      headers,
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return errorResult(
        network,
        chainId,
        "Uniswap V3",
        data?.message || "Erro ao consultar DexPaprika."
      );
    }

    const pools = Array.isArray(data?.results)
      ? data.results.map((pool: any) => {
          const tokens = Array.isArray(pool.tokens) ? pool.tokens : [];

          return {
            id: pool.id ?? null,
            network,
            chainId,
            dex: "Uniswap V3",
            dexId: pool.dex_id ?? dexName,
            volume24hUsd: pool.volume_usd_24h ?? null,
            liquidityUsd: pool.liquidity_usd ?? null,
            transactions24h: pool.transactions_24h ?? null,
            priceUsd: pool.price_usd ?? null,
            priceChange24h: pool.price_change_percentage_24h ?? null,
            tokens,
            token0: tokens[0] ?? null,
            token1: tokens[1] ?? null,
          };
        })
      : [];

    return {
      network: network === "robinhood" ? "Robinhood" : "Arc",
      chainId,
      dex: "Uniswap V3",
      dexId: dexName,
      status: "online",
      total: pools.length,
      hasNextPage: data?.has_next_page ?? false,
      nextCursor: data?.next_cursor ?? null,
      pools,
      errors: null,
    };
  } catch {
    return errorResult(
      network,
      chainId,
      "Uniswap V3",
      "Falha de conexão com DexPaprika."
    );
  }
}

async function getProjectXPools() {
  const apiKey = process.env.DEXPAPRIKA_API_KEY;

  const headers: HeadersInit = {
    accept: "application/json",
  };

  if (apiKey) {
    headers.Authorization = apiKey;
  }

  try {
    const response = await fetch(
      "https://api.dexpaprika.com/networks/hyperevm/pools/search?dex_name=project_x&order_by=volume_usd_24h&sort=desc&limit=50",
      {
        headers,
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return errorResult(
        "HyperEVM",
        999,
        "Project X",
        data?.message || "Erro Project X."
      );
    }

    const pools = (data?.results ?? []).map((pool: any) => ({
      ...pool,
      network: "HyperEVM",
      chainId: 999,
      dex: "Project X",
      liquidityUsd: pool.liquidity_usd ?? null,
      volume24hUsd: pool.volume_usd_24h ?? null,
    }));

    return {
      network: "HyperEVM",
      chainId: 999,
      dex: "Project X",
      dexId: "project_x",
      status: "online",
      total: pools.length,
      pools,
      errors: null,
    };
  } catch {
    return errorResult(
      "HyperEVM",
      999,
      "Project X",
      "Falha de conexão."
    );
  }
}

async function getRaydiumPools() {
  try {
    const response = await fetch(
      "https://api-v3.raydium.io/pools/info/list?poolType=all&poolSortField=liquidity&sortType=desc&pageSize=100&page=1",
      {
        headers: {
          accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok || data?.success === false) {
      return errorResult(
        "Solana",
        101,
        "Raydium",
        data?.msg || "Erro Raydium."
      );
    }

    const raw = data?.data?.data ?? [];

    const pools = raw.map((pool: any) => {
      const token0 = {
        id: pool.mintA?.address ?? pool.mintA ?? null,
        symbol: pool.mintA?.symbol ?? null,
        name: pool.mintA?.name ?? null,
      };

      const token1 = {
        id: pool.mintB?.address ?? pool.mintB ?? null,
        symbol: pool.mintB?.symbol ?? null,
        name: pool.mintB?.name ?? null,
      };

      const xStock =
        isXStock(token0.symbol) || isXStock(token1.symbol);

      return {
        id: pool.id ?? pool.poolId ?? pool.lpMint ?? null,
        network: "Solana",
        chainId: 101,
        dex: "Raydium",
        type: pool.type ?? pool.poolType ?? null,
        token0,
        token1,
        liquidityUsd: pool.tvl ?? pool.tvlUsd ?? null,
        volume24hUsd: pool.day?.volume ?? pool.volume24h ?? null,
        fees24hUsd: pool.day?.volumeFee ?? pool.day?.fees ?? null,
        fee: pool.feeRate ?? null,
        apr: pool.day?.apr ?? pool.apr24h ?? null,
        category: xStock ? "xStocks" : "General",
        isXStock: xStock,
      };
    });

    const xStocks = pools.filter(
      (pool: any) => pool.isXStock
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
  } catch {
    return errorResult(
      "Solana",
      101,
      "Raydium",
      "Falha de conexão."
    );
  }
}

async function getMeteoraPools() {
  try {
    const response = await fetch(
      "https://dlmm.datapi.meteora.ag/pools?page=1&limit=100",
      {
        headers: {
          accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return errorResult(
        "Solana",
        101,
        "Meteora",
        "Erro Meteora."
      );
    }

    const raw = Array.isArray(data)
      ? data
      : data?.data ?? data?.pools ?? [];

    const pools = raw.map((pool: any) => {
      const token0 = pool.token_x ?? pool.tokenX ?? {};
      const token1 = pool.token_y ?? pool.tokenY ?? {};

      const xStock =
        isXStock(token0?.symbol) ||
        isXStock(token1?.symbol);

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
          pool.liquidity ??
          pool.liquidity_usd ??
          null,
        volume24hUsd:
          pool.trade_volume_24h ??
          pool.volume_24h ??
          null,
        fees24hUsd: pool.fees_24h ?? null,
        category: xStock ? "xStocks" : "General",
        isXStock: xStock,
      };
    });

    const xStocks = pools.filter(
      (pool: any) => pool.isXStock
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
  } catch {
    return errorResult(
      "Solana",
      101,
      "Meteora",
      "Falha de conexão."
    );
  }
}

async function getOrcaPools() {
  try {
    const response = await fetch(
      "https://api.orca.so/v2/solana/pools?limit=100",
      {
        headers: {
          accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return errorResult(
        "Solana",
        101,
        "Orca",
        "Erro Orca."
      );
    }

    const raw = Array.isArray(data)
      ? data
      : data?.data ?? data?.pools ?? [];

    const pools = raw.map((pool: any) => {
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

      const xStock =
        isXStock(token0?.symbol) ||
        isXStock(token1?.symbol);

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
        token0,
        token1,
        fee:
          pool.feeRate ??
          pool.fee_rate ??
          pool.feeTier ??
          null,
        liquidityUsd:
          pool.tvlUsdc ??
          pool.tvlUSD ??
          pool.tvl ??
          null,
        volume24hUsd:
          pool.volume24hUsdc ??
          pool.volume24hUsd ??
          pool.volume24h ??
          null,
        fees24hUsd:
          pool.fees24hUsdc ??
          pool.fees24hUsd ??
          null,
        category: xStock ? "xStocks" : "General",
        isXStock: xStock,
      };
    });

    const xStocks = pools.filter(
      (pool: any) => pool.isXStock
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
  } catch {
    return errorResult(
      "Solana",
      101,
      "Orca",
      "Falha de conexão."
    );
  }
}

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          status: "error",
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const [
      ethereum,
      arbitrum,
      base,
      unichain,
      polygon,
      arc,
      robinhood,
      projectX,
      raydium,
      meteora,
      orca,
    ] = await Promise.all([
      getUniswapPools(
        apiKey,
        "Ethereum",
        1,
        SUBGRAPHS.ethereum
      ),

      getUniswapPools(
        apiKey,
        "Arbitrum",
        42161,
        SUBGRAPHS.arbitrum
      ),

      getUniswapPools(
        apiKey,
        "Base",
        8453,
        SUBGRAPHS.base
      ),

      getUniswapPools(
        apiKey,
        "Unichain",
        130,
        SUBGRAPHS.unichain
      ),

      getUniswapPools(
        apiKey,
        "Polygon",
        137,
        SUBGRAPHS.polygon
      ),

      getDexPaprikaPools(
        "arc",
        5042,
        "uniswap_v3"
      ),

      getDexPaprikaPools(
        "robinhood",
        4663,
        "uniswap_v3"
      ),

      getProjectXPools(),

      getRaydiumPools(),

      getMeteoraPools(),

      getOrcaPools(),
    ]);

    const networks = [
      ethereum,
      arbitrum,
      base,
      unichain,
      polygon,
      arc,
      robinhood,
      projectX,
      raydium,
      meteora,
      orca,
    ];

    // Consolida todas as pools de todas as redes
    // para o formato que o painel principal espera.
    const pools = networks.flatMap(
      (network: any) =>
        Array.isArray(network?.pools)
          ? network.pools
          : []
    );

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
        arc: arc.status,
        robinhood: robinhood.status,
        projectX: projectX.status,
        raydium: raydium.status,
        raydiumXStocks:
          raydium.xStocksTotal ?? 0,
        meteora: meteora.status,
        meteoraXStocks:
          meteora.xStocksTotal ?? 0,
        orca: orca.status,
        orcaXStocks:
          orca.xStocksTotal ?? 0,
      },

      allowedNetworks: NETWORKS,

      // IMPORTANTE:
      // agora o painel recebe diretamente data.pools
      pools,

      networks,
    });
  } catch (error) {
    console.error(
      "Pool Radar error:",
      error
    );

    return NextResponse.json(
      {
        status: "error",
        error:
          "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
