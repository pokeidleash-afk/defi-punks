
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
  "SPYX", "QQQX", "NVDAX", "TSLAX", "MSTRX",
  "CRCLX", "SPCX", "AAPLX", "AMZNX", "GOOGLX",
  "METAX", "MSFTX", "COINX", "HOODX", "NFLXX",
  "PLTRX", "AVGOX", "BRK.BX", "GLDX", "IBITX",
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

async function readJsonResponse(response: Response) {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `A API retornou uma resposta que não é JSON. HTTP ${response.status}: ${text.slice(0, 250)}`
    );
  }
}

async function getDexPaprikaPools(
  networkKey: string,
  networkName: string,
  chainId: number,
  dexName: string,
  dexLabel: string,
  limit = 100
) {
  try {
    const params = new URLSearchParams({
      dex_name: dexName,
      order_by: "volume_usd_24h",
      sort: "desc",
      limit: String(limit),
    });

    const url =
      `https://api.dexpaprika.com/networks/${networkKey}/pools/search?${params.toString()}`;

    // A primeira página da DexPaprika pode ser consultada sem chave.
    // Isso evita que uma chave configurada incorretamente bloqueie a consulta.
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });

    const data = await readJsonResponse(response);

    if (!response.ok) {
      return errorResult(
        networkName,
        chainId,
        dexLabel,
        data?.message ||
          data?.error ||
          `DexPaprika respondeu com HTTP ${response.status}.`
      );
    }

    const rawPools = Array.isArray(data?.results) ? data.results : [];

    // Garante que somente o DEX solicitado seja exibido.
    const matchingPools = rawPools.filter((pool: any) => {
      return String(pool?.dex_id ?? "").toLowerCase() === dexName.toLowerCase();
    });

    const pools = matchingPools.map((pool: any) => {
      const tokens = Array.isArray(pool.tokens) ? pool.tokens : [];

      return {
        id: pool.id ?? null,
        network: networkName,
        chainId,
        dex: dexLabel,
        dexId: pool.dex_id ?? dexName,
        volume24hUsd: pool.volume_usd_24h ?? null,
        liquidityUsd: pool.liquidity_usd ?? null,
        transactions24h: pool.transactions_24h ?? null,
        priceUsd: pool.price_usd ?? null,
        priceChange24h: pool.price_change_percentage_24h ?? null,
        fee: pool.fee ?? null,
        createdAt: pool.created_at ?? null,
        tokens,
        token0: tokens[0] ?? null,
        token1: tokens[1] ?? null,
      };
    });

    return {
      network: networkName,
      chainId,
      dex: dexLabel,
      dexId: dexName,
      status: "online",
      total: pools.length,
      hasNextPage: data?.has_next_page ?? false,
      nextCursor: data?.next_cursor ?? null,
      pools,
      errors: null,
    };
  } catch (error: any) {
    return errorResult(
      networkName,
      chainId,
      dexLabel,
      error?.message || "Erro desconhecido ao consultar DexPaprika."
    );
  }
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

    const data = await readJsonResponse(response);

    if (!response.ok || data?.errors) {
      return {
        network,
        chainId,
        dex: "Uniswap V3",
        status: "error",
        pools: [],
        errors: data?.errors ?? [
          {
            message:
              data?.message ||
              `The Graph respondeu com HTTP ${response.status}.`,
          },
        ],
      };
    }

    const pools = (data?.data?.pools ?? []).map((pool: any) => ({
      ...pool,
      network,
      chainId,
      dex: "Uniswap V3",
    }));

    return {
      network,
      chainId,
      dex: "Uniswap V3",
      status: "online",
      total: pools.length,
      pools,
      errors: null,
    };
  } catch (error: any) {
    return {
      network,
      chainId,
      dex: "Uniswap V3",
      status: "error",
      pools: [],
      errors: [{ message: error?.message || "Falha de conexão com The Graph." }],
    };
  }
}

async function getUniswapWithFallback(
  apiKey: string,
  networkKey: string,
  networkName: string,
  chainId: number,
  subgraphId: string
) {
  const graphResult = await getUniswapPools(
    apiKey,
    networkName,
    chainId,
    subgraphId
  );

  if (graphResult.status === "online") {
    return graphResult;
  }

  const fallback = await getDexPaprikaPools(
    networkKey,
    networkName,
    chainId,
    "uniswap_v3",
    "Uniswap V3"
  );

  return {
    ...fallback,
    fallbackFrom: "The Graph",
    fallbackUsed: true,
    originalError: graphResult.errors ?? null,
  };
}

async function getProjectXPools() {
  return getDexPaprikaPools(
    "hyperevm",
    "HyperEVM",
    999,
    "project_x",
    "Project X",
    50
  );
}

async function getRaydiumPools() {
  try {
    const response = await fetch(
      "https://api-v3.raydium.io/pools/info/list?poolType=all&poolSortField=liquidity&sortType=desc&pageSize=100&page=1",
      {
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );

    const data = await readJsonResponse(response);

    if (!response.ok || data?.success === false) {
      return errorResult(
        "Solana",
        101,
        "Raydium",
        data?.msg || `Raydium respondeu com HTTP ${response.status}.`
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

    const xStocks = pools.filter((pool: any) => pool.isXStock);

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
  } catch (error: any) {
    return errorResult(
      "Solana",
      101,
      "Raydium",
      error?.message || "Falha de conexão com Raydium."
    );
  }
}

async function getMeteoraPools() {
  try {
    const response = await fetch(
      "https://dlmm.datapi.meteora.ag/pools?page=1&limit=100",
      {
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );

    const data = await readJsonResponse(response);

    if (!response.ok) {
      return errorResult(
        "Solana",
        101,
        "Meteora",
        data?.message || `Meteora respondeu com HTTP ${response.status}.`
      );
    }

    const raw = Array.isArray(data)
      ? data
      : data?.data ?? data?.pools ?? [];

    const pools = raw.map((pool: any) => {
      const token0 = pool.token_x ?? pool.tokenX ?? {};
      const token1 = pool.token_y ?? pool.tokenY ?? {};
      const xStock =
        isXStock(token0?.symbol) || isXStock(token1?.symbol);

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
        type: pool.pool_type ?? pool.poolType ?? "DLMM",
        token0,
        token1,
        liquidityUsd: pool.liquidity ?? pool.liquidity_usd ?? null,
        volume24hUsd: pool.trade_volume_24h ?? pool.volume_24h ?? null,
        fees24hUsd: pool.fees_24h ?? null,
        category: xStock ? "xStocks" : "General",
        isXStock: xStock,
      };
    });

    const xStocks = pools.filter((pool: any) => pool.isXStock);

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
  } catch (error: any) {
    return errorResult(
      "Solana",
      101,
      "Meteora",
      error?.message || "Falha de conexão com Meteora."
    );
  }
}

async function getOrcaPools() {
  try {
    const response = await fetch(
      "https://api.orca.so/v2/solana/pools?limit=100",
      {
        headers: { accept: "application/json" },
        cache: "no-store",
      }
    );

    const data = await readJsonResponse(response);

    if (!response.ok) {
      return errorResult(
        "Solana",
        101,
        "Orca",
        data?.message || `Orca respondeu com HTTP ${response.status}.`
      );
    }

    const raw = Array.isArray(data)
      ? data
      : data?.data ?? data?.pools ?? [];

    const pools = raw.map((pool: any) => {
      const token0 =
        pool.tokenA ?? pool.token_a ?? pool.token0 ?? {};
      const token1 =
        pool.tokenB ?? pool.token_b ?? pool.token1 ?? {};

      const xStock =
        isXStock(token0?.symbol) || isXStock(token1?.symbol);

      return {
        id: pool.address ?? pool.poolAddress ?? pool.id ?? null,
        network: "Solana",
        chainId: 101,
        dex: "Orca",
        type: pool.type ?? pool.poolType ?? "Whirlpool",
        token0,
        token1,
        fee:
          pool.feeRate ??
          pool.fee_rate ??
          pool.feeTier ??
          null,
        liquidityUsd:
          pool.tvlUsdc ?? pool.tvlUSD ?? pool.tvl ?? null,
        volume24hUsd:
          pool.volume24hUsdc ??
          pool.volume24hUsd ??
          pool.volume24h ??
          null,
        fees24hUsd:
          pool.fees24hUsdc ?? pool.fees24hUsd ?? null,
        category: xStock ? "xStocks" : "General",
        isXStock: xStock,
      };
    });

    const xStocks = pools.filter((pool: any) => pool.isXStock);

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
  } catch (error: any) {
    return errorResult(
      "Solana",
      101,
      "Orca",
      error?.message || "Falha de conexão com Orca."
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
      getUniswapWithFallback(
        apiKey,
        "arbitrum",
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
      getUniswapWithFallback(
        apiKey,
        "polygon",
        "Polygon",
        137,
        SUBGRAPHS.polygon
      ),
      getDexPaprikaPools(
        "arc",
        "Arc",
        5042,
        "uniswap_v3",
        "Uniswap V3"
      ),
      getDexPaprikaPools(
        "robinhood",
        "Robinhood",
        4663,
        "uniswap_v3",
        "Uniswap V3"
      ),
      getProjectXPools(),
      getRaydiumPools(),
      getMeteoraPools(),
      getOrcaPools(),
    ]);

    return NextResponse.json({
      source: "The Graph + DexPaprika + Raydium + Meteora + Orca",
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
        raydiumXStocks: raydium.xStocksTotal ?? 0,
        meteora: meteora.status,
        meteoraXStocks: meteora.xStocksTotal ?? 0,
        orca: orca.status,
        orcaXStocks: orca.xStocksTotal ?? 0,
      },

      allowedNetworks: NETWORKS,

      networks: [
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
      ],
    });
  } catch (error: any) {
    console.error("Pool Radar error:", error);

    return NextResponse.json(
      {
        status: "error",
        error:
          error?.message ||
          "Não foi possível consultar as pools.",
      },
      { status: 500 }
    );
  }
}
