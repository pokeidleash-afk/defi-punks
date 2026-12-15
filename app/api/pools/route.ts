import { NextResponse } from "next/server";

type AnyRecord = Record<string, any>;

const NETWORKS = [
  {
    key: "ethereum",
    name: "Ethereum",
    chainId: 1,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "arbitrum",
    name: "Arbitrum",
    chainId: 42161,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "base",
    name: "Base",
    chainId: 8453,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "robinhood",
    name: "Robinhood",
    chainId: 4663,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "arc",
    name: "Arc",
    chainId: 5042,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "polygon",
    name: "Polygon",
    chainId: 137,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "hyperevm",
    name: "HyperEVM",
    chainId: 999,
    dexIds: ["project_x", "projectx"],
  },
  {
    key: "unichain",
    name: "Unichain",
    chainId: 130,
    dexIds: ["uniswap_v3"],
  },
  {
    key: "solana",
    name: "Solana",
    chainId: 101,
    dexIds: [],
  },
];

const XSTOCK_SYMBOLS = [
  "AAPL",
  "AMZN",
  "COIN",
  "GOOGL",
  "HOOD",
  "META",
  "MSFT",
  "MSTR",
  "NFLX",
  "NVDA",
  "PLTR",
  "QQQ",
  "SPY",
  "TSLA",
  "CRCL",
  "GLD",
  "IAU",
  "SLV",
  "USO",
];

function numberOrNull(value: any): number | null {
  const n = Number(value);

  if (!Number.isFinite(n)) {
    return null;
  }

  return n;
}

function cleanText(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function isXStock(pool: AnyRecord): boolean {
  const textParts: string[] = [];

  if (pool?.name) {
    textParts.push(String(pool.name));
  }

  if (pool?.symbol) {
    textParts.push(String(pool.symbol));
  }

  if (pool?.pair) {
    textParts.push(String(pool.pair));
  }

  if (Array.isArray(pool?.tokens)) {
    for (const token of pool.tokens) {
      if (token?.symbol) {
        textParts.push(String(token.symbol));
      }

      if (token?.name) {
        textParts.push(String(token.name));
      }
    }
  }

  const text = textParts.join(" ").toUpperCase();

  return XSTOCK_SYMBOLS.some((symbol) => {
    const regex = new RegExp(`(^|[^A-Z])${symbol}([^A-Z]|$)`);
    return regex.test(text);
  });
}

function normalizePool(
  pool: AnyRecord,
  networkKey: string,
  networkName: string,
  chainId: number
) {
  const liquidityUsd =
    numberOrNull(pool?.liquidity_usd) ??
    numberOrNull(pool?.liquidityUsd) ??
    numberOrNull(pool?.tvl);

  const volume24hUsd =
    numberOrNull(pool?.volume_usd_24h) ??
    numberOrNull(pool?.volume24hUsd) ??
    numberOrNull(pool?.volume24h);

  let volTvl: number | null = null;

  if (
    liquidityUsd !== null &&
    liquidityUsd > 0 &&
    volume24hUsd !== null
  ) {
    volTvl = volume24hUsd / liquidityUsd;
  }

  const xstock = isXStock(pool);

  const tokens = Array.isArray(pool?.tokens)
    ? pool.tokens.map((token: AnyRecord) => ({
        address: token?.address ?? null,
        symbol: token?.symbol ?? null,
        name: token?.name ?? null,
        priceUsd: numberOrNull(token?.price_usd),
      }))
    : [];

  const tokenSymbols = tokens
    .map((token: AnyRecord) => cleanText(token?.symbol))
    .filter(Boolean);

  const poolName =
    cleanText(pool?.name) ||
    cleanText(pool?.pair) ||
    (tokenSymbols.length > 0 ? tokenSymbols.join(" / ") : "Unknown Pool");

  return {
    id: pool?.id ?? pool?.address ?? `${networkKey}-${Math.random()}`,
    pool: poolName,
    name: poolName,
    dex:
      cleanText(pool?.dex_name) ||
      cleanText(pool?.dex_id) ||
      "Unknown DEX",
    dexId: pool?.dex_id ?? null,
    network: networkName,
    networkKey,
    chainId,

    tvl: liquidityUsd,
    liquidityUsd,

    volume24h: volume24hUsd,
    volume24hUsd,

    volTvl,

    fee: numberOrNull(pool?.fee),
    feeTier: numberOrNull(pool?.fee_tier),

    address: pool?.id ?? pool?.address ?? null,

    tokens,

    isXStock: xstock,
    category: xstock ? "XSTOCK" : "POOL",

    source: "DexPaprika",
  };
}

async function fetchDexPaprika(
  networkKey: string,
  networkName: string,
  chainId: number
): Promise<AnyRecord[]> {
  const allResults: AnyRecord[] = [];

  let cursor: string | null = null;

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams();

    params.set("limit", "100");

    if (cursor) {
      params.set("cursor", cursor);
    }

    const url =
      `https://api.dexpaprika.com/networks/${networkKey}/pools/search?` +
      params.toString();

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");

      throw new Error(
        `DexPaprika ${networkName} HTTP ${response.status}: ${body.slice(
          0,
          300
        )}`
      );
    }

    const data = await response.json();

    const results = Array.isArray(data?.results)
      ? data.results
      : [];

    for (const pool of results) {
      allResults.push(
        normalizePool(
          pool,
          networkKey,
          networkName,
          chainId
        )
      );
    }

    if (!data?.has_next_page || !data?.next_cursor) {
      break;
    }

    cursor = String(data.next_cursor);
  }

  return allResults;
}

function filterByDex(
  pools: AnyRecord[],
  dexIds: string[]
): AnyRecord[] {
  if (!dexIds.length) {
    return pools;
  }

  const wanted = new Set(
    dexIds.map((id) => id.toLowerCase())
  );

  return pools.filter((pool) => {
    const dexId = cleanText(pool?.dexId).toLowerCase();

    return wanted.has(dexId);
  });
}

function uniquePools(pools: AnyRecord[]): AnyRecord[] {
  const map = new Map<string, AnyRecord>();

  for (const pool of pools) {
    const key =
      String(pool?.networkKey ?? "") +
      ":" +
      String(pool?.id ?? pool?.address ?? "");

    if (!map.has(key)) {
      map.set(key, pool);
    }
  }

  return Array.from(map.values());
}

function sortPools(pools: AnyRecord[]): AnyRecord[] {
  return [...pools].sort((a, b) => {
    const volumeA = numberOrNull(a?.volume24hUsd) ?? 0;
    const volumeB = numberOrNull(b?.volume24hUsd) ?? 0;

    return volumeB - volumeA;
  });
}

function buildNetworkResult(
  network: AnyRecord,
  pools: AnyRecord[],
  error?: string
) {
  const xstocks = pools.filter(
    (pool) => pool?.isXStock
  );

  return {
    key: network.key,
    name: network.name,
    chainId: network.chainId,
    status: error ? "error" : "online",
    total: pools.length,
    xStocksTotal: xstocks.length,
    pools,
    errors: error
      ? [
          {
            message: error,
          },
        ]
      : [],
  };
}

export async function GET() {
  try {
    const networkResults = await Promise.all(
      NETWORKS.map(async (network) => {
        try {
          const rawPools = await fetchDexPaprika(
            network.key,
            network.name,
            network.chainId
          );

          let pools = rawPools;

          if (network.dexIds.length > 0) {
            pools = filterByDex(
              rawPools,
              network.dexIds
            );
          }

          pools = uniquePools(pools);
          pools = sortPools(pools);

          return buildNetworkResult(
            network,
            pools
          );
        } catch (error) {
          console.error(
            `DexPaprika ${network.name} error:`,
            error
          );

          return buildNetworkResult(
            network,
            [],
            "DexPaprika connection failed."
          );
        }
      })
    );

    const allPools = sortPools(
      uniquePools(
        networkResults.flatMap(
          (network) => network.pools
        )
      )
    );

    const ethereum = networkResults.find(
      (network) => network.key === "ethereum"
    );

    const arbitrum = networkResults.find(
      (network) => network.key === "arbitrum"
    );

    const base = networkResults.find(
      (network) => network.key === "base"
    );

    const robinhood = networkResults.find(
      (network) => network.key === "robinhood"
    );

    const arc = networkResults.find(
      (network) => network.key === "arc"
    );

    const polygon = networkResults.find(
      (network) => network.key === "polygon"
    );

    const hyperEvm = networkResults.find(
      (network) => network.key === "hyperevm"
    );

    const unichain = networkResults.find(
      (network) => network.key === "unichain"
    );

    const solana = networkResults.find(
      (network) => network.key === "solana"
    );

    const solanaPools = solana?.pools ?? [];

    const raydiumPools = solanaPools.filter(
      (pool) => {
        const dex = cleanText(pool?.dexId)
          .toLowerCase();

        return (
          dex.includes("raydium") ||
          cleanText(pool?.dex)
            .toLowerCase()
            .includes("raydium")
        );
      }
    );

    const meteoraPools = solanaPools.filter(
      (pool) => {
        const dex = cleanText(pool?.dexId)
          .toLowerCase();

        return (
          dex.includes("meteora") ||
          cleanText(pool?.dex)
            .toLowerCase()
            .includes("meteora")
        );
      }
    );

    const orcaPools = solanaPools.filter(
      (pool) => {
        const dex = cleanText(pool?.dexId)
          .toLowerCase();

        return (
          dex.includes("orca") ||
          cleanText(pool?.dex)
            .toLowerCase()
            .includes("orca")
        );
      }
    );

    const xstocks = allPools.filter(
      (pool) => pool?.isXStock
    );

    return NextResponse.json({
      source: "DexPaprika",
      status:
        allPools.length > 0
          ? "online"
          : "empty",

      total: allPools.length,
      xStocksTotal: xstocks.length,

      allowedNetworks: NETWORKS,

      summary: {
        ethereum:
          ethereum?.status ?? "error",
        ethereumPools:
          ethereum?.total ?? 0,

        arbitrum:
          arbitrum?.status ?? "error",
        arbitrumPools:
          arbitrum?.total ?? 0,

        base:
          base?.status ?? "error",
        basePools:
          base?.total ?? 0,

        robinhood:
          robinhood?.status ?? "error",
        robinhoodPools:
          robinhood?.total ?? 0,

        arc:
          arc?.status ?? "error",
        arcPools:
          arc?.total ?? 0,

        polygon:
          polygon?.status ?? "error",
        polygonPools:
          polygon?.total ?? 0,

        hyperEvm:
          hyperEvm?.status ?? "error",
        hyperEvmPools:
          hyperEvm?.total ?? 0,

        unichain:
          unichain?.status ?? "error",
        unichainPools:
          unichain?.total ?? 0,

        solana:
          solana?.status ?? "error",
        solanaPools:
          solana?.total ?? 0,

        raydium:
          raydiumPools.length > 0
            ? "online"
            : "empty",
        raydiumPools:
          raydiumPools.length,
        raydiumXStocks:
          raydiumPools.filter(
            (pool) => pool?.isXStock
          ).length,

        meteora:
          meteoraPools.length > 0
            ? "online"
            : "empty",
        meteoraPools:
          meteoraPools.length,
        meteoraXStocks:
          meteoraPools.filter(
            (pool) => pool?.isXStock
          ).length,

        orca:
          orcaPools.length > 0
            ? "online"
            : "empty",
        orcaPools:
          orcaPools.length,
        orcaXStocks:
          orcaPools.filter(
            (pool) => pool?.isXStock
          ).length,
      },

      pools: allPools,

      networks: networkResults,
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
