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

function addVolTvl(pool: any) {
  const volume = Number(
    pool.volume24hUsd ??
      pool.volume_usd_24h ??
      pool.volumeUSD ??
      pool.volume24h ??
      pool.volume_24h ??
      0
  );

  const tvl = Number(
    pool.liquidityUsd ??
      pool.liquidity_usd ??
      pool.totalValueLockedUSD ??
      pool.tvl ??
      pool.tvlUsd ??
      pool.tvlUSD ??
      pool.liquidity ??
      pool.tvlUsdc ??
      0
  );

  const validVolume =
    Number.isFinite(volume) && volume >= 0 ? volume : null;

  const validTvl =
    Number.isFinite(tvl) && tvl > 0 ? tvl : null;

  return {
    ...pool,
    volume24hUsd: validVolume,
    liquidityUsd: validTvl,
    volTvl:
      validVolume !== null && validTvl !== null
        ? validVolume / validTvl
        : null,
  };
}

async function getUniswapPools(
  network: string,
  chainId: number,
  subgraphId: string
) {
  try {
    const apiKey =
      process.env.THE_GRAPH_API_KEY ||
      process.env.UNISWAP_API_KEY ||
      "";

    if (!apiKey) {
      return {
        network,
        chainId,
        status: "error",
        pools: [],
        error: "THE_GRAPH_API_KEY não configurada",
      };
    }

    const query =
      "query { pools(first: 50, orderBy: totalValueLockedUSD, orderDirection: desc) { " +
      "id feeTier volumeUSD totalValueLockedUSD " +
      "token0 { id symbol name decimals } " +
      "token1 { id symbol name decimals } } }";

    const graphUrl =
      "https://gateway.thegraph.com/api/" +
      apiKey +
      "/subgraphs/id/" +
      subgraphId;

    const response = await fetch(graphUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        network,
        chainId,
        status: "error",
        pools: [],
        error: "The Graph HTTP " + response.status,
      };
    }

    const data = await response.json();

    if (data?.errors?.length) {
      return {
        network,
        chainId,
        status: "error",
        pools: [],
        error:
          data.errors[0]?.message ??
          "Erro no The Graph",
      };
    }

    const pools = (data?.data?.pools ?? []).map(
      (pool: any) =>
        addVolTvl({
          ...pool,
          network,
          chainId,
          dex: "Uniswap V3",
          volume24hUsd: pool.volumeUSD,
          liquidityUsd: pool.totalValueLockedUSD,
        })
    );

    return {
      network,
      chainId,
      status: "online",
      pools,
      hasNextPage: false,
    };
  } catch (error: any) {
    return {
      network,
      chainId,
      status: "error",
      pools: [],
      error:
        error?.message ??
        "Erro desconhecido",
    };
  }
}

async function getDexPaprikaPools(
  network: string,
  chainId: number,
  dexName: string
) {
  try {
    const apiKey =
      process.env.DEXPAPRIKA_API_KEY || "";

    if (!apiKey) {
      return {
        network,
        chainId,
        status: "error",
        pools: [],
        error:
          "DEXPAPRIKA_API_KEY não configurada",
      };
    }

    const url =
      "https://api.dexpaprika.com/networks/" +
      network +
      "/pools/search" +
      "?dex_name=" +
      dexName +
      "&order_by=volume_usd_24h" +
      "&sort=desc" +
      "&limit=100";

    const response = await fetch(url, {
      headers: {
        Authorization: apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        network,
        chainId,
        status: "error",
        pools: [],
        error:
          "DexPaprika HTTP " +
          response.status,
      };
    }

    const data = await response.json();

    const pools = Array.isArray(data?.results)
      ? data.results.map((pool: any) => {
          const tokens = Array.isArray(pool.tokens)
            ? pool.tokens
            : [];

          return addVolTvl({
            id: pool.id ?? null,
            network,
            chainId,
            dex: "Uniswap V3",
            dexId:
              pool.dex_id ?? dexName,
            volume24hUsd:
              pool.volume_usd_24h ?? null,
            liquidityUsd:
              pool.liquidity_usd ?? null,
            transactions24h:
              pool.transactions_24h ?? null,
            priceUsd:
              pool.price_usd ?? null,
            priceChange24h:
              pool.price_change_percentage_24h ??
              null,
            tokens,
            token0: tokens[0] ?? null,
            token1: tokens[1] ?? null,
          });
        })
      : [];

    return {
      network,
      chainId,
      status: "online",
      pools,
      hasNextPage:
        Boolean(data?.has_next_page),
      nextCursor:
        data?.next_cursor ?? null,
    };
  } catch (error: any) {
    return {
      network,
      chainId,
      status: "error",
      pools: [],
      error:
        error?.message ??
        "Erro DexPaprika",
    };
  }
}

async function getProjectXPools() {
  try {
    const apiKey =
      process.env.DEXPAPRIKA_API_KEY || "";

    if (!apiKey) {
      return {
        network: "HyperEVM",
        chainId: 999,
        status: "error",
        pools: [],
        error:
          "DEXPAPRIKA_API_KEY não configurada",
      };
    }

    const url =
      "https://api.dexpaprika.com/networks/hyperevm/pools/search" +
      "?dex_name=project_x" +
      "&order_by=volume_usd_24h" +
      "&sort=desc" +
      "&limit=50";

    const response = await fetch(url, {
      headers: {
        Authorization: apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        network: "HyperEVM",
        chainId: 999,
        status: "error",
        pools: [],
        error:
          "Project X HTTP " +
          response.status,
      };
    }

    const data = await response.json();

    const pools = (data?.results ?? []).map(
      (pool: any) =>
        addVolTvl({
          ...pool,
          network: "HyperEVM",
          chainId: 999,
          dex: "Project X",
          liquidityUsd:
            pool.liquidity_usd ?? null,
          volume24hUsd:
            pool.volume_usd_24h ?? null,
        })
    );

    return {
      network: "HyperEVM",
      chainId: 999,
      status: "online",
      pools,
      hasNextPage:
        Boolean(data?.has_next_page),
      nextCursor:
        data?.next_cursor ?? null,
    };
  } catch (error: any) {
    return {
      network: "HyperEVM",
      chainId: 999,
      status: "error",
      pools: [],
      error:
        error?.message ??
        "Erro Project X",
    };
  }
}

function isXStock(symbol: any) {
  if (!symbol) return false;

  const value =
    String(symbol).toUpperCase();

  const symbols = [
    "AAPLX",
    "AMZNX",
    "GOOGLX",
    "MSFTX",
    "NVDA",
    "TSLAX",
    "COINX",
    "MSTRX",
    "SPYX",
    "QQQX",
    "META",
  ];

  return symbols.some((item) =>
    value.includes(item)
  );
}

async function getRaydiumPools() {
  try {
    const url =
      "https://api-v3.raydium.io/pools/info/list" +
      "?poolType=all" +
      "&poolSortField=volume24h" +
      "&sortType=desc" +
      "&pageSize=100" +
      "&page=1";

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        network: "Solana",
        chainId: 101,
        status: "error",
        pools: [],
        xStocksTotal: 0,
        error:
          "Raydium HTTP " +
          response.status,
      };
    }

    const data = await response.json();

    const raw =
      data?.data?.data ??
      data?.data ??
      [];

    const pools = raw.map((pool: any) => {
      const token0 = {
        id:
          pool.mintA?.address ??
          pool.mintA ??
          null,
        symbol:
          pool.mintA?.symbol ?? null,
        name:
          pool.mintA?.name ?? null,
      };

      const token1 = {
        id:
          pool.mintB?.address ??
          pool.mintB ??
          null,
        symbol:
          pool.mintB?.symbol ?? null,
        name:
          pool.mintB?.name ?? null,
      };

      const xStock =
        isXStock(token0.symbol) ||
        isXStock(token1.symbol);

      return addVolTvl({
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
          pool.tvl ??
          pool.tvlUsd ??
          null,
        volume24hUsd:
          pool.day?.volume ??
          pool.volume24h ??
          null,
        fees24hUsd:
          pool.day?.volumeFee ??
          pool.day?.fees ??
          null,
        fee:
          pool.feeRate ?? null,
        apr:
          pool.day?.apr ??
          pool.apr24h ??
          null,
        category:
          xStock ? "xStocks" : "General",
        isXStock: xStock,
      });
    });

    return {
      network: "Solana",
      chainId: 101,
      status: "online",
      pools,
      xStocksTotal:
        pools.filter(
          (pool: any) => pool.isXStock
        ).length,
    };
  } catch (error: any) {
    return {
      network: "Solana",
      chainId: 101,
      status: "error",
      pools: [],
      xStocksTotal: 0,
      error:
        error?.message ??
        "Erro Raydium",
    };
  }
}

async function getMeteoraPools() {
  try {
    const response = await fetch(
      "https://dlmm-api.meteora.ag/pair/all",
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return {
        network: "Solana",
        chainId: 101,
        status: "error",
        pools: [],
        xStocksTotal: 0,
        error:
          "Meteora HTTP " +
          response.status,
      };
    }

    const data = await response.json();

    const raw = Array.isArray(data)
      ? data
      : data?.pairs ??
        data?.data ??
        [];

    const pools = raw.map((pool: any) => {
      const token0 =
        pool.token_x ??
        pool.tokenX ??
        {};

      const token1 =
        pool.token_y ??
        pool.tokenY ??
        {};

      const xStock =
        isXStock(token0?.symbol) ||
        isXStock(token1?.symbol);

      return addVolTvl({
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
        fees24hUsd:
          pool.fees_24h ?? null,
        category:
          xStock ? "xStocks" : "General",
        isXStock: xStock,
      });
    });

    return {
      network: "Solana",
      chainId: 101,
      status: "online",
      pools,
      xStocksTotal:
        pools.filter(
          (pool: any) => pool.isXStock
        ).length,
    };
  } catch (error: any) {
    return {
      network: "Solana",
      chainId: 101,
      status: "error",
      pools: [],
      xStocksTotal: 0,
      error:
        error?.message ??
        "Erro Meteora",
    };
  }
}

async function getOrcaPools() {
  try {
    const response = await fetch(
      "https://api.orca.so/v2/solana/pools",
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return {
        network: "Solana",
        chainId: 101,
        status: "error",
        pools: [],
        xStocksTotal: 0,
        error:
          "Orca HTTP " +
          response.status,
      };
    }

    const data = await response.json();

    const raw = Array.isArray(data)
      ? data
      : data?.data ??
        data?.pools ??
        [];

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

      return addVolTvl({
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
        category:
          xStock ? "xStocks" : "General",
        isXStock: xStock,
      });
    });

    return {
      network: "Solana",
      chainId: 101,
      status: "online",
      pools,
      xStocksTotal:
        pools.filter(
          (pool: any) => pool.isXStock
        ).length,
    };
  } catch (error: any) {
    return {
      network: "Solana",
      chainId: 101,
      status: "error",
      pools: [],
      xStocksTotal: 0,
      error:
        error?.message ??
        "Erro Orca",
    };
  }
}

export async function GET() {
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
      "Ethereum",
      1,
      SUBGRAPHS.ethereum
    ),
    getUniswapPools(
      "Arbitrum",
      42161,
      SUBGRAPHS.arbitrum
    ),
    getUniswapPools(
      "Base",
      8453,
      SUBGRAPHS.base
    ),
    getUniswapPools(
      "Unichain",
      130,
      SUBGRAPHS.unichain
    ),
    getUniswapPools(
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

  const pools = networks.flatMap(
    (network: any) =>
      Array.isArray(network?.pools)
        ? network.pools.map(
            (pool: any) =>
              addVolTvl(pool)
          )
        : []
  );

  return NextResponse.json({
    source:
      "The Graph + DexPaprika + Raydium + Meteora + Orca",
    status: "online",
    summary: {
      ethereum:
        ethereum.status,
      arbitrum:
        arbitrum.status,
      base:
        base.status,
      unichain:
        unichain.status,
      polygon:
        polygon.status,
      arc:
        arc.status,
      robinhood:
        robinhood.status,
      projectX:
        projectX.status,
      raydium:
        raydium.status,
      raydiumXStocks:
        raydium.xStocksTotal ?? 0,
      meteora:
        meteora.status,
      meteoraXStocks:
        meteora.xStocksTotal ?? 0,
      orca:
        orca.status,
      orcaXStocks:
        orca.xStocksTotal ?? 0,
    },
    allowedNetworks: NETWORKS,
    pools,
    networks,
  });
}
