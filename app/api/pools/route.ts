import { NextResponse } from "next/server";

const NETWORKS = [
  { key: "ethereum", name: "Ethereum", chainId: 1 },
  { key: "arbitrum", name: "Arbitrum", chainId: 42161 },
  { key: "base", name: "Base", chainId: 8453 },
  { key: "robinhood", name: "Robinhood", chainId: 4663 },
  { key: "arc", name: "Arc", chainId: 5042 },
  { key: "polygon", name: "Polygon", chainId: 137 },
  { key: "hyperevm", name: "HyperEVM", chainId: 999 },
  { key: "unichain", name: "Unichain", chainId: 130 },
  { key: "solana", name: "Solana", chainId: 101 },
];

function numberOrNull(value: any): number | null {
  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

function normalizePool(
  pool: any,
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

  const volTvl =
    liquidityUsd !== null &&
    liquidityUsd > 0 &&
    volume24hUsd !== null
      ? volume24hUsd / liquidityUsd
      : null;

  const tokens = Array.isArray(pool?.tokens)
    ? pool.tokens.map((token: any) => ({
        address: token?.address ?? null,
        symbol: token?.symbol ?? null,
        name: token?.name ?? null,
        priceUsd: numberOrNull(token?.price_usd),
      }))
    : [];

  const symbols = tokens
    .map((token: any) => token?.symbol)
    .filter(Boolean);

  const name =
    pool?.name ||
    pool?.pair ||
    (symbols.length > 0
      ? symbols.join(" / ")
      : "Unknown Pool");

  return {
    id:
      pool?.id ??
      pool?.address ??
      `${networkKey}-${Date.now()}-${Math.random()}`,

    pool: name,
    name,

    dex:
      pool?.dex_name ??
      pool?.dex_id ??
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

    address:
      pool?.id ??
      pool?.address ??
      null,

    tokens,

    source: "DexPaprika",
  };
}

async function testDexPaprika(
  networkKey: string
) {
  const url =
    `https://api.dexpaprika.com/networks/${networkKey}/pools/search?limit=10`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const text = await response.text();

    let data: any = null;

    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }

    if (!response.ok) {
      return {
        ok: false,
        httpStatus: response.status,
        httpStatusText: response.statusText,
        url,
        responsePreview: text.slice(0, 1000),
      };
    }

    return {
      ok: true,
      httpStatus: response.status,
      url,
      resultCount: Array.isArray(data?.results)
        ? data.results.length
        : 0,
      hasNextPage: data?.has_next_page ?? false,
      nextCursor: data?.next_cursor ?? null,
      firstPool:
        Array.isArray(data?.results) &&
        data.results.length > 0
          ? {
              id: data.results[0]?.id ?? null,
              dexId: data.results[0]?.dex_id ?? null,
              dexName:
                data.results[0]?.dex_name ?? null,
              volume24h:
                data.results[0]?.volume_usd_24h ?? null,
              liquidity:
                data.results[0]?.liquidity_usd ?? null,
            }
          : null,
    };
  } catch (error: any) {
    return {
      ok: false,
      url,
      errorName:
        error?.name ??
        "UnknownError",
      errorMessage:
        error?.message ??
        String(error),
      errorCause:
        error?.cause
          ? String(error.cause)
          : null,
    };
  }
}

async function fetchPools(
  networkKey: string,
  networkName: string,
  chainId: number
) {
  const result = await testDexPaprika(networkKey);

  if (!result.ok) {
    return {
      key: networkKey,
      name: networkName,
      chainId,
      status: "error",
      diagnostic: result,
      pools: [],
    };
  }

  const url =
    `https://api.dexpaprika.com/networks/${networkKey}/pools/search?limit=100`;

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const data = await response.json();

    const results = Array.isArray(data?.results)
      ? data.results
      : [];

    const pools = results.map((pool: any) =>
      normalizePool(
        pool,
        networkKey,
        networkName,
        chainId
      )
    );

    return {
      key: networkKey,
      name: networkName,
      chainId,
      status: response.ok
        ? "online"
        : "error",
      httpStatus: response.status,
      total: pools.length,
      pools,
      diagnostic: result,
    };
  } catch (error: any) {
    return {
      key: networkKey,
      name: networkName,
      chainId,
      status: "error",
      pools: [],
      diagnostic: {
        ...result,
        fetchError: {
          name:
            error?.name ??
            "UnknownError",
          message:
            error?.message ??
            String(error),
          cause:
            error?.cause
              ? String(error.cause)
              : null,
        },
      },
    };
  }
}

export async function GET() {
  try {
    const networks = await Promise.all(
      NETWORKS.map((network) =>
        fetchPools(
          network.key,
          network.name,
          network.chainId
        )
      )
    );

    const allPools = networks
      .flatMap((network) => network.pools ?? [])
      .sort(
        (a: any, b: any) =>
          (b?.volume24hUsd ?? 0) -
          (a?.volume24hUsd ?? 0)
      );

    const ethereum =
      networks.find(
        (network) =>
          network.key === "ethereum"
      ) ?? null;

    return NextResponse.json({
      source: "DexPaprika",

      status:
        allPools.length > 0
          ? "online"
          : "diagnostic",

      total: allPools.length,

      diagnostic: {
        message:
          "DexPaprika diagnostic mode. The real HTTP or fetch error is shown below.",
        ethereum: ethereum?.diagnostic ?? null,
      },

      allowedNetworks: NETWORKS,

      summary: Object.fromEntries(
        networks.map((network) => [
          network.key,
          {
            status: network.status,
            total:
              network.total ?? 0,
            httpStatus:
              network.httpStatus ?? null,
          },
        ])
      ),

      pools: allPools,

      networks,
    });
  } catch (error: any) {
    console.error(
      "Pool Radar diagnostic error:",
      error
    );

    return NextResponse.json(
      {
        source: "DexPaprika",
        status: "error",
        error: {
          name:
            error?.name ??
            "UnknownError",
          message:
            error?.message ??
            String(error),
          cause:
            error?.cause
              ? String(error.cause)
              : null,
        },
      },
      {
        status: 500,
      }
    );
  }
}
