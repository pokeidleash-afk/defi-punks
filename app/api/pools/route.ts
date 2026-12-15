import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type RawPool = {
  id?: string;
  name?: string;
  dex_id?: string;
  dex_name?: string;
  chain?: string;
  volume_usd_24h?: number | string | null;
  liquidity_usd?: number | string | null;
  tokens?: Array<{
    id?: string;
    symbol?: string;
    name?: string;
    address?: string;
    price_usd?: number | string | null;
  }>;
};

type DexResponse = {
  results?: RawPool[];
  has_next_page?: boolean;
  next_cursor?: string | null;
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
  token0?: string;
  token1?: string;
  isXStock: boolean;
  category: string;
};

type NetworkResult = {
  key: string;
  name: string;
  chainId: number;
  dex: string;
  status: "online" | "error";
  pools: Pool[];
  total: number;
  xStocksTotal: number;
  error?: string;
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
    key: "robinhood",
    name: "Robinhood",
    chainId: 4663,
  },
  {
    key: "arc",
    name: "Arc",
    chainId: 5042,
  },
  {
    key: "hyperevm",
    name: "HyperEVM",
    chainId: 999,
  },
  {
    key: "solana",
    name: "Solana",
    chainId: 101,
  },
];

const XSTOCK_SYMBOLS = [
  "AAPLX",
  "AMZNX",
  "COINX",
  "GOOGLX",
  "HOODX",
  "META",
  "METAx",
  "MSFTX",
  "MSTRX",
  "NFLXX",
  "NVDAx",
  "NVDA",
  "PLTRX",
  "SPYX",
  "TSLAX",
  "TSM",
  "TSMX",
];

function numberOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

function cleanSymbol(symbol: string | undefined | null): string {
  return String(symbol ?? "")
    .trim()
    .toUpperCase();
}

function isXStock(pool: RawPool): boolean {
  const symbols = (pool.tokens ?? []).map((token) =>
    cleanSymbol(token.symbol)
  );

  return symbols.some((symbol) => XSTOCK_SYMBOLS.includes(symbol));
}

function poolName(pool: RawPool): string {
  if (pool.name && pool.name.trim()) {
    return pool.name.trim();
  }

  const symbols = (pool.tokens ?? [])
    .map((token) => token.symbol)
    .filter(Boolean);

  if (symbols.length >= 2) {
    return `${symbols[0]}/${symbols[1]}`;
  }

  return "Unknown Pool";
}

function normalizePool(
  pool: RawPool,
  network: {
    key: string;
    name: string;
    chainId: number;
  }
): Pool | null {
  if (!pool.id) {
    return null;
  }

  const liquidityUsd = numberOrNull(pool.liquidity_usd) ?? 0;
  const volume24hUsd = numberOrNull(pool.volume_usd_24h) ?? 0;

  const volTvl =
    liquidityUsd > 0 ? volume24hUsd / liquidityUsd : 0;

  const tokens = pool.tokens ?? [];

  const token0 = tokens[0]?.symbol ?? "";
  const token1 = tokens[1]?.symbol ?? "";

  const xstock = isXStock(pool);

  return {
    id: pool.id,
    pool: poolName(pool),
    name: poolName(pool),
    dex: pool.dex_name ?? pool.dex_id ?? "Unknown DEX",
    dexId: pool.dex_id ?? "",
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

function matchesDex(
  pool: RawPool,
  networkKey: string,
  wantedDex: string
): boolean {
  const dexId = String(pool.dex_id ?? "").toLowerCase();
  const dexName = String(pool.dex_name ?? "").toLowerCase();

  const wanted = wantedDex.toLowerCase();

  if (wanted === "uniswap_v3") {
    return (
      dexId === "uniswap_v3" ||
      dexId === "uniswap-v3" ||
      dexName.includes("uniswap v3")
    );
  }

  if (wanted === "raydium") {
    return (
      dexId.includes("raydium") ||
      dexName.includes("raydium")
    );
  }

  if (wanted === "meteora") {
    return (
      dexId.includes("meteora") ||
      dexName.includes("meteora")
    );
  }

  if (wanted === "orca") {
    return (
      dexId === "orca" ||
      dexId.includes("orca") ||
      dexName.includes("orca")
    );
  }

  if (wanted === "project_x") {
    return (
      dexId.includes("project") ||
      dexId.includes("project_x") ||
      dexId.includes("project-x") ||
      dexName.includes("project x")
    );
  }

  return (
    dexId === wanted ||
    dexName === wanted ||
    dexName.includes(wanted)
  );
}

async function fetchDexPaprika(
  network: {
    key: string;
    name: string;
    chainId: number;
  }
): Promise<RawPool[]> {
  const allPools: RawPool[] = [];

  let cursor: string | null = null;

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams();

    params.set("limit", "100");

    if (cursor) {
      params.set("cursor", cursor);
    }

    const url =
      `https://api.dexpaprika.com/networks/${encodeURIComponent(
        network.key
      )}/pools/search?${params.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `DexPaprika ${network.name}: HTTP ${response.status}`
      );
    }

    const data = (await response.json()) as DexResponse;

    if (Array.isArray(data.results)) {
      allPools.push(...data.results);
    }

    if (!data.has_next_page || !data.next_cursor) {
      break;
    }

    cursor = data.next_cursor;
  }

  return allPools;
}

function normalizeNetworkPools(
  rawPools: RawPool[],
  network: {
    key: string;
    name: string;
    chainId: number;
  },
  dexFilter?: string
): Pool[] {
  const filtered = dexFilter
    ? rawPools.filter((pool) =>
        matchesDex(pool, network.key, dexFilter)
      )
    : rawPools;

  return filtered
    .map((pool) => normalizePool(pool, network))
    .filter((pool): pool is Pool => pool !== null)
    .sort((a, b) => b.volume24hUsd - a.volume24hUsd);
}

function networkError(
  network: {
    key: string;
    name: string;
    chainId: number;
  },
  message: string
): NetworkResult {
  return {
    key: network.key,
    name: network.name,
    chainId: network.chainId,
    dex:
      network.key === "solana"
        ? "Solana DEXs"
        : "Uniswap V3",
    status: "error",
    pools: [],
    total: 0,
    xStocksTotal: 0,
    error: message,
  };
}

export async function GET() {
  try {
    const networkMap = new Map(
      NETWORKS.map((network) => [network.key, network])
    );

    const results = await Promise.all(
      NETWORKS.map(async (network): Promise<NetworkResult> => {
        try {
          const rawPools = await fetchDexPaprika(network);

          let pools: Pool[] = [];

          if (network.key === "solana") {
            pools = normalizeNetworkPools(
              rawPools,
              network
            ).filter((pool) => {
              const dex = pool.dexId.toLowerCase();
              const name = pool.dex.toLowerCase();

              return (
                dex.includes("raydium") ||
                dex.includes("meteora") ||
                dex.includes("orca") ||
                name.includes("raydium") ||
                name.includes("meteora") ||
                name.includes("orca")
              );
            });
          } else if (network.key === "hyperevm") {
            pools = normalizeNetworkPools(
              rawPools,
              network,
              "project_x"
            );

            if (pools.length === 0) {
              pools = normalizeNetworkPools(
                rawPools,
                network
              );
            }
          } else {
            pools = normalizeNetworkPools(
              rawPools,
              network,
              "uniswap_v3"
            );
          }

          return {
            key: network.key,
            name: network.name,
            chainId: network.chainId,
            dex:
              network.key === "solana"
                ? "Raydium · Meteora · Orca"
                : network.key === "hyperevm"
                ? "Project X"
                : "Uniswap V3",
            status: "online",
            pools,
            total: pools.length,
            xStocksTotal: pools.filter(
              (pool) => pool.isXStock
            ).length,
          };
        } catch (error) {
          return networkError(
            network,
            error instanceof Error
              ? error.message
              : "DexPaprika connection failed."
          );
        }
      })
    );

    const allPools = results.flatMap(
      (result) => result.pools
    );

    const uniquePools = Array.from(
      new Map(
        allPools.map((pool) => [pool.id, pool])
      ).values()
    );

    uniquePools.sort(
      (a, b) => b.volume24hUsd - a.volume24hUsd
    );

    const ethereum =
      results.find((r) => r.key === "ethereum");

    const arbitrum =
      results.find((r) => r.key === "arbitrum");

    const base =
      results.find((r) => r.key === "base");

    const unichain =
      results.find((r) => r.key === "unichain");

    const polygon =
      results.find((r) => r.key === "polygon");

    const robinhood =
      results.find((r) => r.key === "robinhood");

    const arc =
      results.find((r) => r.key === "arc");

    const hyperEvm =
      results.find((r) => r.key === "hyperevm");

    const solana =
      results.find((r) => r.key === "solana");

    const raydiumPools =
      solana?.pools.filter((pool) => {
        const dex = `${pool.dexId} ${pool.dex}`.toLowerCase();
        return dex.includes("raydium");
      }) ?? [];

    const meteoraPools =
      solana?.pools.filter((pool) => {
        const dex = `${pool.dexId} ${pool.dex}`.toLowerCase();
        return dex.includes("meteora");
      }) ?? [];

    const orcaPools =
      solana?.pools.filter((pool) => {
        const dex = `${pool.dexId} ${pool.dex}`.toLowerCase();
        return dex.includes("orca");
      }) ?? [];

    const xStocksTotal = uniquePools.filter(
      (pool) => pool.isXStock
    ).length;

    const summary = {
      ethereum: ethereum?.status ?? "error",
      ethereumPools: ethereum?.total ?? 0,

      arbitrum: arbitrum?.status ?? "error",
      arbitrumPools: arbitrum?.total ?? 0,

      base: base?.status ?? "error",
      basePools: base?.total ?? 0,

      unichain: unichain?.status ?? "error",
      unichainPools: unichain?.total ?? 0,

      polygon: polygon?.status ?? "error",
      polygonPools: polygon?.total ?? 0,

      robinhood: robinhood?.status ?? "error",
      robinhoodPools: robinhood?.total ?? 0,

      arc: arc?.status ?? "error",
      arcPools: arc?.total ?? 0,

      hyperEvm: hyperEvm?.status ?? "error",
      hyperEvmPools: hyperEvm?.total ?? 0,

      solana: solana?.status ?? "error",
      solanaPools: solana?.total ?? 0,

      raydium: solana?.status ?? "error",
      raydiumPools: raydiumPools.length,
      raydiumXStocks: raydiumPools.filter(
        (pool) => pool.isXStock
      ).length,

      meteora: solana?.status ?? "error",
      meteoraPools: meteoraPools.length,
      meteoraXStocks: meteoraPools.filter(
        (pool) => pool.isXStock
      ).length,

      orca: solana?.status ?? "error",
      orcaPools: orcaPools.length,
      orcaXStocks: orcaPools.filter(
        (pool) => pool.isXStock
      ).length,
    };

    return NextResponse.json(
      {
        source: "DexPaprika",
        status: uniquePools.length > 0
          ? "online"
          : "empty",

        total: uniquePools.length,
        xStocksTotal,

        allowedNetworks: NETWORKS.map(
          (network) => ({
            key: network.key,
            name: network.name,
            chainId: network.chainId,
            dex:
              network.key === "solana"
                ? "Raydium · Meteora · Orca"
                : network.key === "hyperevm"
                ? "Project X"
                : "Uniswap V3",
          })
        ),

        summary,

        pools: uniquePools.slice(0, 500),

        networks: results.map(
          (result) => ({
            key: result.key,
            name: result.name,
            chainId: result.chainId,
            dex: result.dex,
            status: result.status,
            total: result.total,
            xStocksTotal: result.xStocksTotal,
            pools: result.pools,
            ...(result.error
              ? { error: result.error }
              : {}),
          })
        ),
      },
      {
        headers: {
          "Cache-Control":
            "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        source: "DexPaprika",
        status: "error",
        total: 0,
        xStocksTotal: 0,
        allowedNetworks: NETWORKS,
        summary: {},
        pools: [],
        networks: [],
        error:
          error instanceof Error
            ? error.message
            : "Unexpected pools error.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "no-store, max-age=0",
        },
      }
    );
  }
}
