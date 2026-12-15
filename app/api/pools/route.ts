import { NextResponse } from "next/server";

type NetworkConfig = {
  key: string;
  name: string;
  chainId: number;
  dex?: string;
};

const NETWORKS: NetworkConfig[] = [
  {
    key: "ethereum",
    name: "Ethereum",
    chainId: 1,
    dex: "Uniswap V3",
  },
  {
    key: "arbitrum",
    name: "Arbitrum",
    chainId: 42161,
    dex: "Uniswap V3",
  },
  {
    key: "base",
    name: "Base",
    chainId: 8453,
    dex: "Uniswap V3",
  },
  {
    key: "unichain",
    name: "Unichain",
    chainId: 130,
    dex: "Uniswap V3",
  },
  {
    key: "polygon",
    name: "Polygon",
    chainId: 137,
    dex: "Uniswap V3",
  },
  {
    key: "robinhood",
    name: "Robinhood",
    chainId: 4663,
    dex: "Uniswap V3",
  },
  {
    key: "arc",
    name: "Arc",
    chainId: 5042,
    dex: "Uniswap V3",
  },
  {
    key: "hyperevm",
    name: "HyperEVM",
    chainId: 999,
    dex: "Project X",
  },
  {
    key: "solana",
    name: "Solana",
    chainId: 101,
  },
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
  if (!symbol) {
    return false;
  }

  const value = String(symbol)
    .trim()
    .toUpperCase();

  return (
    XSTOCK_SYMBOLS.has(value) ||
    value.endsWith("X")
  );
}

function numberOrNull(value: any) {
  const n = Number(value);

  if (!Number.isFinite(n)) {
    return null;
  }

  return n;
}

function normalizePool(
  pool: any,
  network: string,
  chainId: number,
  defaultDex: string
) {
  const tokens = Array.isArray(pool?.tokens)
    ? pool.tokens
    : [];

  const token0 =
    pool?.token0 ??
    tokens[0] ??
    pool?.tokenA ??
    pool?.token_a ??
    {};

  const token1 =
    pool?.token1 ??
    tokens[1] ??
    pool?.tokenB ??
    pool?.token_b ??
    {};

  const symbol0 =
    token0?.symbol ??
    token0?.ticker ??
    "";

  const symbol1 =
    token1?.symbol ??
    token1?.ticker ??
    "";

  const liquidityUsd = numberOrNull(
    pool?.liquidity_usd ??
      pool?.liquidityUsd ??
      pool?.tvl_usd ??
      pool?.tvlUsd ??
      pool?.tvl
  );

  const volume24hUsd = numberOrNull(
    pool?.volume_usd_24h ??
      pool?.volume24hUsd ??
      pool?.volume24h ??
      pool?.volume_24h
  );

  const volTvl =
    liquidityUsd !== null &&
    liquidityUsd > 0 &&
    volume24hUsd !== null
      ? volume24hUsd / liquidityUsd
      : null;

  const xStock =
    isXStock(symbol0) ||
    isXStock(symbol1);

  const dex =
    pool?.dex_name ??
    pool?.dex_id ??
    defaultDex;

  return {
    ...pool,

    id:
      pool?.id ??
      pool?.address ??
      pool?.pool_address ??
      pool?.poolAddress ??
      null,

    network,
    chainId,
    dex,

    token0,
    token1,

    liquidityUsd,
    volume24hUsd,

    tvl: liquidityUsd,
    volume24h: volume24hUsd,

    volTvl,

    isXStock: xStock,
    category: xStock
      ? "xStocks"
      : "General",
  };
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
    total: 0,
    pools: [],
    xStocks: [],
    xStocksTotal: 0,
    errors: [
      {
        message,
      },
    ],
  };
}

async function getDexPaprikaPools(
  networkKey: string,
  networkName: string,
  chainId: number,
  dexName?: string,
  limit = 100
) {
  const apiKey =
    process.env.DEXPAPRIKA_API_KEY;

  try {
    const params = new URLSearchParams();

    params.set(
      "order_by",
      "volume_usd_24h"
    );

    params.set(
      "sort",
      "desc"
    );

    params.set(
      "limit",
      String(limit)
    );

    if (dexName) {
      params.set(
        "dex_name",
        dexName
      );
    }

    const url =
      "https://api.dexpaprika.com/networks/" +
      networkKey +
      "/pools/search?" +
      params.toString();

    const headers: HeadersInit = {
      accept: "application/json",
    };

    if (apiKey) {
      headers.Authorization = apiKey;
    }

    const response = await fetch(
      url,
      {
        method: "GET",
        headers,
        cache: "no-store",
      }
    );

    const data =
      await response.json();

    if (!response.ok) {
      return errorResult(
        networkName,
        chainId,
        dexName ?? "DEX",
        data?.message ??
          "DexPaprika request failed."
      );
    }

    const rawPools =
      Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.data)
        ? data.data
        : [];

    const pools = rawPools.map(
      (pool: any) =>
        normalizePool(
          pool,
          networkName,
          chainId,
          dexName ?? "DEX"
        )
    );

    const xStocks =
      pools.filter(
        (pool: any) =>
          pool.isXStock === true
      );

    return {
      network: networkName,
      chainId,
      dex:
        dexName ?? "DEX",
      dexId:
        dexName ?? null,
      status: "online",
      total: pools.length,
      pools,
      xStocks,
      xStocksTotal:
        xStocks.length,
      hasNextPage:
        data?.has_next_page ??
        false,
      nextCursor:
        data?.next_cursor ??
        null,
      errors: null,
    };
  } catch (error) {
    console.error(
      "DexPaprika error:",
      networkName,
      error
    );

    return errorResult(
      networkName,
      chainId,
      dexName ?? "DEX",
      "DexPaprika connection failed."
    );
  }
}

async function getSolanaDex(
  dexName: string
) {
  return getDexPaprikaPools(
    "solana",
    "Solana",
    101,
    dexName,
    100
  );
}

export async function GET() {
  try {
    const [
      ethereum,
      arbitrum,
      base,
      unichain,
      polygon,
      robinhood,
      arc,
      hyperEvm,
      solana,
      raydium,
      meteora,
      orca,
    ] = await Promise.all([
      getDexPaprikaPools(
        "ethereum",
        "Ethereum",
        1,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "arbitrum",
        "Arbitrum",
        42161,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "base",
        "Base",
        8453,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "unichain",
        "Unichain",
        130,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "polygon",
        "Polygon",
        137,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "robinhood",
        "Robinhood",
        4663,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "arc",
        "Arc",
        5042,
        "uniswap_v3",
        100
      ),

      getDexPaprikaPools(
        "hyperevm",
        "HyperEVM",
        999,
        "project_x",
        100
      ),

      getDexPaprikaPools(
        "solana",
        "Solana",
        101,
        undefined,
        100
      ),

      getSolanaDex(
        "raydium"
      ),

      getSolanaDex(
        "meteora"
      ),

      getSolanaDex(
        "orca"
      ),
    ]);

    const networks = [
      ethereum,
      arbitrum,
      base,
      unichain,
      polygon,
      robinhood,
      arc,
      hyperEvm,
      solana,
      raydium,
      meteora,
      orca,
    ];

    const pools =
      networks.flatMap(
        (network: any) =>
          Array.isArray(
            network?.pools
          )
            ? network.pools
            : []
      );

    const xStocks =
      pools.filter(
        (pool: any) =>
          pool?.isXStock === true
      );

    return NextResponse.json({
      source: "DexPaprika",

      status: "online",

      total:
        pools.length,

      xStocksTotal:
        xStocks.length,

      allowedNetworks:
        NETWORKS,

      summary: {
        ethereum:
          ethereum.status,
        ethereumPools:
          ethereum.total,

        arbitrum:
          arbitrum.status,
        arbitrumPools:
          arbitrum.total,

        base:
          base.status,
        basePools:
          base.total,

        unichain:
          unichain.status,
        unichainPools:
          unichain.total,

        polygon:
          polygon.status,
        polygonPools:
          polygon.total,

        robinhood:
          robinhood.status,
        robinhoodPools:
          robinhood.total,

        arc:
          arc.status,
        arcPools:
          arc.total,

        hyperEvm:
          hyperEvm.status,
        hyperEvmPools:
          hyperEvm.total,

        solana:
          solana.status,
        solanaPools:
          solana.total,

        raydium:
          raydium.status,
        raydiumPools:
          raydium.total,
        raydiumXStocks:
          raydium.xStocksTotal,

        meteora:
          meteora.status,
        meteoraPools:
          meteora.total,
        meteoraXStocks:
          meteora.xStocksTotal,

        orca:
          orca.status,
        orcaPools:
          orca.total,
        orcaXStocks:
          orca.xStocksTotal,
      },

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
        error: "Pool Radar error.",
      },
      {
        status: 500,
      }
    );
  }
}
