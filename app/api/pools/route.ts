import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RawPool = {
  id?: string;
  dex_id?: string;
  dex_name?: string;
  chain?: string;
  volume_usd_24h?: number | string | null;
  liquidity_usd?: number | string | null;
  tokens?: Array<{
    id?: string;
    symbol?: string;
    name?: string;
  }>;
};

type DexResponse = {
  results?: RawPool[];
  has_next_page?: boolean;
  next_cursor?: string | null;
};

type Network = {
  key: string;
  name: string;
  chainId: number;
  dex: string;
};

type Pool = {
  id: string;
  pool: string;
  name: string;
  dex: string;
  dexId: string;
  network: string;
  chainId: number;
  tvl: number;
  volume24h: number;
  liquidityUsd: number;
  volume24hUsd: number;
  volTvl: number;
  token0: string;
  token1: string;
  isXStock: boolean;
  category: string;
};

const NETWORKS: Network[] = [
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
    dex: "Raydium · Meteora · Orca",
  },
];

const XSTOCK_SYMBOLS = new Set([
  "AAPLX",
  "AMZNX",
  "COINX",
  "GOOGLX",
  "HOODX",
  "MSFTX",
  "MSTRX",
  "NFLXX",
  "NVDA",
  "NVDAX",
  "PLTRX",
  "SPYX",
  "TSLAX",
  "TSMX",
]);

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const number = Number(value);

    if (Number.isFinite(number)) {
      return number;
    }
  }

  return 0;
}

function poolLabel(pool: RawPool): string {
  const symbols = (pool.tokens ?? [])
    .map((token) => token.symbol)
    .filter(Boolean);

  if (symbols.length >= 2) {
    return `${symbols[0]}/${symbols[1]}`;
  }

  return pool.dex_name ?? pool.dex_id ?? "Pool";
}

function checkXStock(pool: RawPool): boolean {
  return (pool.tokens ?? []).some((token) => {
    const symbol = String(token.symbol ?? "").toUpperCase();
    return XSTOCK_SYMBOLS.has(symbol);
  });
}

function normalizePool(
  raw: RawPool,
  network: Network
): Pool | null {
  if (!raw.id) {
    return null;
  }

  const liquidityUsd = toNumber(raw.liquidity_usd);
  const volume24hUsd = toNumber(raw.volume_usd_24h);

  const volTvl =
    liquidityUsd > 0
      ? volume24hUsd / liquidityUsd
      : 0;

  const token0 = raw.tokens?.[0]?.symbol ?? "";
  const token1 = raw.tokens?.[1]?.symbol ?? "";

  const xstock = checkXStock(raw);

  return {
    id: raw.id,
    pool: poolLabel(raw),
    name: poolLabel(raw),
    dex: raw.dex_name ?? raw.dex_id ?? "Unknown",
    dexId: raw.dex_id ?? "",
    network: network.name,
    chainId: network.chainId,
    tvl: liquidityUsd,
    volume24h: volume24hUsd,
    liquidityUsd,
    volume24hUsd,
    volTvl,
    token0,
    token1,
    isXStock: xstock,
    category: xstock ? "XSTOCK" : "GENERAL",
  };
}

function isUniswapV3(pool: RawPool): boolean {
  const dexId = String(pool.dex_id ?? "").toLowerCase();
  const dexName = String(pool.dex_name ?? "").toLowerCase();

  return (
    dexId === "uniswap_v3" ||
    dexName === "uniswap v3"
  );
}

function isRaydium(pool: RawPool): boolean {
  const value = `${pool.dex_id ?? ""} ${pool.dex_name ?? ""}`.toLowerCase();

  return value.includes("raydium");
}

function isMeteora(pool: RawPool): boolean {
  const value = `${pool.dex_id ?? ""} ${pool.dex_name ?? ""}`.toLowerCase();

  return value.includes("meteora");
}

function isOrca(pool: RawPool): boolean {
  const value = `${pool.dex_id ?? ""} ${pool.dex_name ?? ""}`.toLowerCase();

  return value.includes("orca");
}

function isProjectX(pool: RawPool): boolean {
  const dexId = String(pool.dex_id ?? "").toLowerCase();
  const dexName = String(pool.dex_name ?? "").toLowerCase();

  return (
    dexId === "project_x" ||
    dexName.includes("project x")
  );
}

async function requestDexPaprika(
  network: Network,
  cursor?: string
): Promise<DexResponse> {
  const params = new URLSearchParams();

  params.set("order_by", "volume_usd_24h");
  params.set("sort", "desc");
  params.set("limit", "100");

  if (cursor) {
    params.set("cursor", cursor);
  }

  const url =
    `https://api.dexpaprika.com/networks/${network.key}/pools/search?${params.toString()}`;

  const apiKey = process.env.DEXPAPRIKA_API_KEY;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "DeFi-Punks-Pool-Radar/1.0",
  };

  if (apiKey) {
    headers.Authorization = apiKey;
  }

  const response = await fetch(url, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  const text = await response.text();

  let data: DexResponse & {
    error?: string;
    message?: string;
  };

  try {
    data = JSON.parse(text);
  } catch {
    data = {
      error: text,
    };
  }

  if (!response.ok) {
    throw new Error(
      `DexPaprika ${network.name}: HTTP ${response.status} - ${
        data.error ??
        data.message ??
        "request failed"
      }`
    );
  }

  return data;
}

async function fetchNetwork(
  network: Network
): Promise<RawPool[]> {
  const first = await requestDexPaprika(network);

  const pools = Array.isArray(first.results)
    ? [...first.results]
    : [];

  let cursor = first.next_cursor ?? null;

  if (!cursor) {
    return pools;
  }

  for (let page = 0; page < 4; page++) {
    if (!cursor) {
      break;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, 350)
    );

    const next = await requestDexPaprika(
      network,
      cursor
    );

    if (Array.isArray(next.results)) {
      pools.push(...next.results);
    }

    cursor = next.next_cursor ?? null;

    if (!next.has_next_page) {
      break;
    }
  }

  return pools;
}

function filterPools(
  rawPools: RawPool[],
  network: Network
): Pool[] {
  let filtered: RawPool[];

  if (network.key === "solana") {
    filtered = rawPools.filter(
      (pool) =>
        isRaydium(pool) ||
        isMeteora(pool) ||
        isOrca(pool)
    );
  } else if (network.key === "hyperevm") {
    filtered = rawPools.filter(isProjectX);
  } else {
    filtered = rawPools.filter(isUniswapV3);
  }

  return filtered
    .map((pool) =>
      normalizePool(pool, network)
    )
    .filter(
      (pool): pool is Pool =>
        pool !== null
    )
    .sort(
      (a, b) =>
        b.volume24hUsd -
        a.volume24hUsd
    );
}

function errorNetwork(
  network: Network,
  error: unknown
) {
  return {
    key: network.key,
    name: network.name,
    chainId: network.chainId,
    dex: network.dex,
    status: "error",
    total: 0,
    xStocksTotal: 0,
    pools: [] as Pool[],
    error:
      error instanceof Error
        ? error.message
        : "Unknown DexPaprika error.",
  };
}

export async function GET() {
  const results: Array<{
    key: string;
    name: string;
    chainId: number;
    dex: string;
    status: string;
    total: number;
    xStocksTotal: number;
    pools: Pool[];
    error?: string;
  }> = [];

  for (const network of NETWORKS) {
    try {
      const rawPools =
        await fetchNetwork(network);

      const pools =
        filterPools(rawPools, network);

      results.push({
        key: network.key,
        name: network.name,
        chainId: network.chainId,
        dex: network.dex,
        status: "online",
        total: pools.length,
        xStocksTotal: pools.filter(
          (pool) => pool.isXStock
        ).length,
        pools,
      });

      await new Promise((resolve) =>
        setTimeout(resolve, 700)
      );
    } catch (error) {
      results.push(
        errorNetwork(network, error)
      );

      await new Promise((resolve) =>
        setTimeout(resolve, 1000)
      );
    }
  }

  const allPools = results.flatMap(
    (result) => result.pools
  );

  const uniquePools = Array.from(
    new Map(
      allPools.map((pool) => [
        `${pool.network}-${pool.id}`,
        pool,
      ])
    ).values()
  );

  uniquePools.sort(
    (a, b) =>
      b.volume24hUsd -
      a.volume24hUsd
  );

  const solanaPools =
    results.find(
      (result) =>
        result.key === "solana"
    )?.pools ?? [];

  const raydiumPools =
    solanaPools.filter(isRaydiumPool);

  const meteoraPools =
    solanaPools.filter(isMeteoraPool);

  const orcaPools =
    solanaPools.filter(isOrcaPool);

  const byKey = (key: string) =>
    results.find(
      (result) => result.key === key
    );

  const summary = {
    ethereum:
      byKey("ethereum")?.status ??
      "error",
    ethereumPools:
      byKey("ethereum")?.total ?? 0,

    arbitrum:
      byKey("arbitrum")?.status ??
      "error",
    arbitrumPools:
      byKey("arbitrum")?.total ?? 0,

    base:
      byKey("base")?.status ?? "error",
    basePools:
      byKey("base")?.total ?? 0,

    unichain:
      byKey("unichain")?.status ??
      "error",
    unichainPools:
      byKey("unichain")?.total ?? 0,

    polygon:
      byKey("polygon")?.status ??
      "error",
    polygonPools:
      byKey("polygon")?.total ?? 0,

    robinhood:
      byKey("robinhood")?.status ??
      "error",
    robinhoodPools:
      byKey("robinhood")?.total ?? 0,

    arc:
      byKey("arc")?.status ?? "error",
    arcPools:
      byKey("arc")?.total ?? 0,

    hyperEvm:
      byKey("hyperevm")?.status ??
      "error",
    hyperEvmPools:
      byKey("hyperevm")?.total ?? 0,

    solana:
      byKey("solana")?.status ??
      "error",
    solanaPools:
      byKey("solana")?.total ?? 0,

    raydium:
      byKey("solana")?.status ??
      "error",
    raydiumPools:
      raydiumPools.length,
    raydiumXStocks:
      raydiumPools.filter(
        (pool) => pool.isXStock
      ).length,

    meteora:
      byKey("solana")?.status ??
      "error",
    meteoraPools:
      meteoraPools.length,
    meteoraXStocks:
      meteoraPools.filter(
        (pool) => pool.isXStock
      ).length,

    orca:
      byKey("solana")?.status ??
      "error",
    orcaPools:
      orcaPools.length,
    orcaXStocks:
      orcaPools.filter(
        (pool) => pool.isXStock
      ).length,
  };

  return NextResponse.json(
    {
      source: "DexPaprika",
      status:
        uniquePools.length > 0
          ? "online"
          : "empty",

      total: uniquePools.length,

      xStocksTotal:
        uniquePools.filter(
          (pool) => pool.isXStock
        ).length,

      allowedNetworks:
        NETWORKS,

      summary,

      pools:
        uniquePools.slice(0, 500),

      networks:
        results,
    },
    {
      headers: {
        "Cache-Control":
          "no-store, max-age=0",
      },
    }
  );
}

function isRaydiumPool(
  pool: Pool
): boolean {
  const value =
    `${pool.dexId} ${pool.dex}`.toLowerCase();

  return value.includes("raydium");
}

function isMeteoraPool(
  pool: Pool
): boolean {
  const value =
    `${pool.dexId} ${pool.dex}`.toLowerCase();

  return value.includes("meteora");
}

function isOrcaPool(
  pool: Pool
): boolean {
  const value =
    `${pool.dexId} ${pool.dex}`.toLowerCase();

  return value.includes("orca");
}
