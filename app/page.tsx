"use client";

import { useEffect, useState } from "react";
import HashReport from "./components/HashReport";

type Coin = {
  rank: number;
  id: string;
  name: string;
  symbol: string;
  image?: string;
  priceUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
};

type Xstock = {
  rank: number;
  id: string;
  name: string;
  symbol: string;
  image?: string;
  priceUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
};

type Pool = {
  id?: string;
  name?: string;
  pair?: string;
  symbol?: string;
  token0?: {
    symbol?: string;
    name?: string;
  };
  token1?: {
    symbol?: string;
    name?: string;
  };
  dex?: string;
  network?: string;
  feeTier?: number | string;
  totalValueLockedUSD?: number | string | null;
  tvl?: number | string | null;
  liquidityUsd?: number | string | null;
  volumeUSD?: number | string | null;
  volume24h?: number | string | null;
  volume24hUsd?: number | string | null;
  volTvl?: number | null;
};

function money(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

function compactMoney(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function pct(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";

  const sign = value >= 0 ? "+" : "";

  return sign + value.toFixed(2) + "%";
}

function pctClass(value: number | null | undefined) {
  if (value == null) return "text-zinc-400";

  return value >= 0
    ? "text-emerald-400"
    : "text-red-400";
}

function poolName(pool: Pool) {
  if (pool.pair) return pool.pair;
  if (pool.name) return pool.name;
  if (pool.symbol) return pool.symbol;

  const a =
    pool.token0?.symbol ??
    pool.token0?.name;

  const b =
    pool.token1?.symbol ??
    pool.token1?.name;

  if (a && b) return a + "/" + b;

  return "Pool";
}

function poolTvl(pool: Pool) {
  const value =
    pool.liquidityUsd ??
    pool.tvl ??
    pool.totalValueLockedUSD ??
    null;

  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

function poolVolume(pool: Pool) {
  const value =
    pool.volume24hUsd ??
    pool.volume24h ??
    pool.volumeUSD ??
    null;

  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

function poolVolumeTvl(pool: Pool) {
  const apiRatio = Number(pool.volTvl);

  if (
    Number.isFinite(apiRatio) &&
    apiRatio >= 0
  ) {
    return apiRatio;
  }

  const tvl = poolTvl(pool);
  const volume = poolVolume(pool);

  if (
    tvl == null ||
    tvl <= 0 ||
    volume == null ||
    volume < 0
  ) {
    return null;
  }

  return volume / tvl;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<
    "pools" | "hash" | "xstocks" | "wallet" | "crypto"
  >("pools");

  const [coins, setCoins] = useState<Coin[]>([]);
  const [xstocks, setXstocks] =
    useState<Xstock[]>([]);
  const [pools, setPools] = useState<Pool[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [hashGeneratedAt, setHashGeneratedAt] =
    useState<string | undefined>();

  const [searchCrypto, setSearchCrypto] =
    useState("");

  const [searchXstocks, setSearchXstocks] =
    useState("");

  const [cryptoPage, setCryptoPage] =
    useState(1);

  const [xstocksPage, setXstocksPage] =
    useState(1);

  const [reportVisible, setReportVisible] =
    useState(false);

  async function loadPools() {
    try {
      const response = await fetch(
        "/api/pools",
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          "Erro ao carregar pools."
        );
      }

      const data =
        await response.json();

      let rawPools: any[] = [];

      if (Array.isArray(data)) {
        rawPools = data;
      } else if (Array.isArray(data?.pools)) {
        rawPools = data.pools;
      } else if (
        Array.isArray(data?.data?.pools)
      ) {
        rawPools = data.data.pools;
      } else if (
        Array.isArray(data?.result?.pools)
      ) {
        rawPools = data.result.pools;
      }

      const normalizedPools: Pool[] =
        rawPools.map((pool: any) => {
          const token0 =
            pool?.token0 ?? {};

          const token1 =
            pool?.token1 ?? {};

          const pair =
            pool?.pair ??
            pool?.name ??
            pool?.symbol ??
            (
              token0?.symbol &&
              token1?.symbol
                ? token0.symbol +
                  "/" +
                  token1.symbol
                : undefined
            );

          const tvl =
            pool?.liquidityUsd ??
            pool?.tvl ??
            pool?.totalValueLockedUSD ??
            pool?.totalValueLocked ??
            pool?.liquidityUSD ??
            pool?.totalValueLockedUsd ??
            pool?.tvlUsd ??
            pool?.tvlUSD ??
            null;

          const volume24h =
            pool?.volume24hUsd ??
            pool?.volume24h ??
            pool?.volume24hUSD ??
            pool?.volumeUSD24h ??
            pool?.volumeUSD ??
            pool?.volume_usd_24h ??
            pool?.volume ??
            null;

          const tvlNumber =
            Number(tvl);

          const volumeNumber =
            Number(volume24h);

          const ratioFromApi =
            Number(pool?.volTvl);

          const computedVolTvl =
            Number.isFinite(ratioFromApi) &&
            ratioFromApi >= 0
              ? ratioFromApi
              : Number.isFinite(tvlNumber) &&
                tvlNumber > 0 &&
                Number.isFinite(volumeNumber) &&
                volumeNumber >= 0
              ? volumeNumber / tvlNumber
              : null;

          return {
            id:
              pool?.id ??
              pool?.address ??
              pool?.poolAddress ??
              undefined,

            name:
              pool?.name ??
              pair ??
              undefined,

            pair,

            symbol:
              pool?.symbol ??
              undefined,

            token0: {
              symbol:
                token0?.symbol ??
                token0?.ticker ??
                undefined,
              name:
                token0?.name ??
                undefined,
            },

            token1: {
              symbol:
                token1?.symbol ??
                token1?.ticker ??
                undefined,
              name:
                token1?.name ??
                undefined,
            },

            dex:
              pool?.dex ??
              pool?.protocol ??
              pool?.exchange ??
              "Uniswap",

            network:
              pool?.network ??
              pool?.chain ??
              pool?.chainName ??
              "Ethereum",

            feeTier:
              pool?.feeTier ??
              pool?.fee ??
              undefined,

            totalValueLockedUSD:
              tvl,

            tvl,

            liquidityUsd:
              tvl,

            volumeUSD:
              pool?.volumeUSD ??
              volume24h,

            volume24h,

            volume24hUsd:
              volume24h,

            volTvl:
              computedVolTvl,
          };
        });

      console.log(
        "Pools carregadas:",
        normalizedPools.length
      );

      setPools(normalizedPools);
    } catch (err) {
      console.error(
        "Erro ao carregar pools:",
        err
      );

      setPools([]);
    }
  }

  async function loadXstocks() {
    try {
      const response = await fetch(
        "/api/xstocks?page=1&perPage=250",
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          "Erro ao carregar xStocks."
        );
      }

      const data =
        await response.json();

      setXstocks(
        Array.isArray(data?.assets)
          ? data.assets
          : []
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function loadCoins() {
    try {
      const response = await fetch(
        "/api/crypto?page=1&perPage=250",
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          "Erro ao carregar cotações."
        );
      }

      const data =
        await response.json();

      setCoins(
        Array.isArray(data?.coins)
          ? data.coins
          : Array.isArray(data)
          ? data
          : []
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function refreshAll() {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadPools(),
        loadXstocks(),
        loadCoins(),
      ]);
    } catch {
      setError(
        "Não foi possível atualizar todos os dados."
      );
    } finally {
      setLoading(false);
    }
  }

  function generateHashReport() {
    setHashGeneratedAt(
      new Date().toLocaleString(
        "pt-BR",
        {
          dateStyle: "short",
          timeStyle: "medium",
        }
      )
    );

    setReportVisible(true);
  }

  useEffect(() => {
    refreshAll();
  }, []);

  const filteredCoins =
    coins.filter((coin) => {
      const q =
        searchCrypto
          .trim()
          .toLowerCase();

      if (!q) return true;

      return (
        coin.name
          .toLowerCase()
          .includes(q) ||
        coin.symbol
          .toLowerCase()
          .includes(q)
      );
    });

  const filteredXstocks =
    xstocks.filter((asset) => {
      const q =
        searchXstocks
          .trim()
          .toLowerCase();

      if (!q) return true;

      return (
        asset.name
          .toLowerCase()
          .includes(q) ||
        asset.symbol
          .toLowerCase()
          .includes(q)
      );
    });

  const cryptoPerPage = 25;
  const xstocksPerPage = 25;

  const cryptoStart =
    (cryptoPage - 1) *
    cryptoPerPage;

  const xstocksStart =
    (xstocksPage - 1) *
    xstocksPerPage;

  const visibleCoins =
    filteredCoins.slice(
      cryptoStart,
      cryptoStart +
        cryptoPerPage
    );

  const visibleXstocks =
    filteredXstocks.slice(
      xstocksStart,
      xstocksStart +
        xstocksPerPage
    );

  const totalCryptoPages =
    Math.max(
      1,
      Math.ceil(
        filteredCoins.length /
          cryptoPerPage
      )
    );

  const totalXstocksPages =
    Math.max(
      1,
      Math.ceil(
        filteredXstocks.length /
          xstocksPerPage
      )
    );

  const xstocksMarketCap =
    xstocks.reduce(
      (sum, item) =>
        sum +
        (item.marketCapUsd ?? 0),
      0
    );

  const xstocksVolume =
    xstocks.reduce(
      (sum, item) =>
        sum +
        (item.volume24hUsd ?? 0),
      0
    );

  return (
    <main className="min-h-screen bg-[#03070b] text-zinc-100">
      <div className="mx-auto max-w-[1600px] px-4 py-5 md:px-6">

        <header className="mb-5 border border-emerald-500/20 bg-[#071018] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>
              <div className="mb-2 text-xs font-bold tracking-[0.3em] text-emerald-400">
                DeFi.Punks™ // INSTITUTIONAL DESK
              </div>

              <h1 className="text-3xl font-black tracking-[0.18em] text-white md:text-5xl">
                POOL{" "}
                <span className="text-cyan-400">
                  RADAR
                </span>
              </h1>

              <p className="mt-2 text-xs tracking-[0.2em] text-zinc-500">
                NEO™ ANALYST SYSTEM // DEFI INTELLIGENCE TERMINAL
              </p>
            </div>

            <div className="flex flex-wrap gap-2">

              <button
                onClick={refreshAll}
                className="border border-emerald-500/40 bg-emerald-500/5 px-4 py-2 text-xs font-bold tracking-wider text-emerald-400 hover:bg-emerald-500/10"
              >
                {loading
                  ? "ATUALIZANDO..."
                  : "ATUALIZAR"}
              </button>

            </div>

          </div>
        </header>

        <nav className="mb-5 flex flex-wrap gap-2 border-b border-white/10 pb-3">

          {[
            ["pools", "POOLS"],
            ["hash", "HASH REPORT"],
            ["xstocks", "XSTOCKS"],
            ["wallet", "CARTEIRA"],
            ["crypto", "COTAÇÕES"],
          ].map(
            ([id, label]) => (
              <button
                key={id}
                onClick={() =>
                  setActiveTab(
                    id as
                      | "pools"
                      | "hash"
                      | "xstocks"
                      | "wallet"
                      | "crypto"
                  )
                }
                className={`px-4 py-2 text-xs font-bold tracking-[0.15em] transition ${
                  activeTab === id
                    ? "border border-emerald-400/60 bg-emerald-400/10 text-emerald-300"
                    : "border border-transparent text-zinc-500 hover:text-zinc-200"
                }`}
              >
                {label}
              </button>
            )
          )}

        </nav>

        {error && (
          <div className="mb-5 border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {activeTab === "pools" && (
          <section>

            <div className="mb-5 grid gap-3 md:grid-cols-3">

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  POOLS
                </div>

                <div className="mt-2 text-3xl font-black text-white">
                  {pools.length}
                </div>
              </div>

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  MAIOR TVL
                </div>

                <div className="mt-2 text-3xl font-black text-emerald-400">
                  {compactMoney(
                    Math.max(
                      0,
                      ...pools
                        .map(poolTvl)
                        .filter(
                          (
                            v
                          ): v is number =>
                            v !==
                            null
                        )
                    )
                  )}
                </div>
              </div>

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  STATUS
                </div>

                <div className="mt-2 text-xl font-black text-cyan-400">
                  LIVE
                </div>
              </div>

            </div>

            <div className="overflow-x-auto border border-white/10 bg-[#071018]">

              <table className="w-full min-w-[850px] text-left text-sm">

                <thead className="border-b border-white/10 text-xs tracking-wider text-zinc-500">

                  <tr>
                    <th className="p-4">
                      POOL
                    </th>

                    <th className="p-4">
                      DEX
                    </th>

                    <th className="p-4">
                      NETWORK
                    </th>

                    <th className="p-4">
                      TVL
                    </th>

                    <th className="p-4">
                      VOLUME
                    </th>

                    <th className="p-4">
                      VOL/TVL
                    </th>
                  </tr>

                </thead>

                <tbody>

                  {pools
                    .slice(0, 50)
                    .map(
                      (
                        pool,
                        index
                      ) => {

                        const ratio =
                          poolVolumeTvl(
                            pool
                          );

                        return (
                          <tr
                            key={
                              pool.id ??
                              `${poolName(
                                pool
                              )}-${index}`
                            }
                            className="border-b border-white/5 hover:bg-white/[0.02]"
                          >

                            <td className="p-4 font-bold text-white">
                              {poolName(
                                pool
                              )}
                            </td>

                            <td className="p-4 text-zinc-400">
                              {pool.dex ??
                                "—"}
                            </td>

                            <td className="p-4 text-zinc-400">
                              {pool.network ??
                                "—"}
                            </td>

                            <td className="p-4 text-emerald-400">
                              {compactMoney(
                                poolTvl(
                                  pool
                                )
                              )}
                            </td>

                            <td className="p-4 text-zinc-300">
                              {compactMoney(
                                poolVolume(
                                  pool
                                )
                              )}
                            </td>

                            <td className="p-4 text-cyan-400">
                              {ratio ==
                              null
                                ? "—"
                                : ratio.toFixed(
                                    2
                                  ) +
                                  "x"}
                            </td>

                          </tr>
                        );
                      }
                    )}

                </tbody>

              </table>

            </div>

          </section>
        )}

        {activeTab === "hash" && (
          <section>

            <div className="mb-5 flex flex-col gap-3 border border-emerald-500/20 bg-[#071018] p-5 md:flex-row md:items-center md:justify-between">

              <div>

                <div className="text-xs font-bold tracking-[0.2em] text-emerald-400">
                  HASH REPORT 3.0
                </div>

                <div className="mt-2 text-sm text-zinc-500">
                  NEO™ ANALYST // INSTITUTIONAL MARKET INTELLIGENCE
                </div>

              </div>

              <button
                onClick={generateHashReport}
                className="border border-emerald-400/60 bg-emerald-400/10 px-5 py-3 text-xs font-black tracking-[0.15em] text-emerald-300 hover:bg-emerald-400/20"
              >
                GERAR HASH REPORT
              </button>

            </div>

            {!reportVisible ? (

              <div className="border border-white/10 bg-[#071018] p-12 text-center">

                <div className="text-4xl font-black tracking-[0.15em] text-zinc-700">
                  HASH REPORT 3.0
                </div>

                <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-zinc-500">
                  Clique em GERAR HASH REPORT para abrir o relatório institucional NEO™.
                </p>

              </div>

            ) : (

              <HashReport
                pools={pools}
                coins={coins}
              />

            )}

          </section>
        )}

        {activeTab === "xstocks" && (
          <section>

            <div className="mb-5 grid gap-3 md:grid-cols-4">

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  XSTOCKS
                </div>

                <div className="mt-2 text-3xl font-black text-white">
                  {xstocks.length}
                </div>
              </div>

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  MARKET CAP
                </div>

                <div className="mt-2 text-2xl font-black text-emerald-400">
                  {compactMoney(
                    xstocksMarketCap
                  )}
                </div>
              </div>

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  VOLUME 24H
                </div>

                <div className="mt-2 text-2xl font-black text-cyan-400">
                  {compactMoney(
                    xstocksVolume
                  )}
                </div>
              </div>

              <div className="border border-white/10 bg-[#071018] p-5">
                <div className="text-xs tracking-widest text-zinc-500">
                  SOURCE
                </div>

                <div className="mt-2 text-xl font-black text-white">
                  COINGECKO
                </div>
              </div>

            </div>

            <div className="mb-4">

              <input
                value={searchXstocks}
                onChange={(e) => {
                  setSearchXstocks(
                    e.target.value
                  );
                  setXstocksPage(1);
                }}
                placeholder="Buscar xStock..."
                className="w-full border border-white/10 bg-[#071018] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-cyan-400/50"
              />

            </div>

            <div className="overflow-x-auto border border-white/10 bg-[#071018]">

              <table className="w-full min-w-[1200px] text-left text-sm">

                <thead className="border-b border-white/10 text-xs tracking-wider text-zinc-500">

                  <tr>
                    <th className="p-4">#</th>
                    <th className="p-4">ATIVO</th>
                    <th className="p-4">PREÇO</th>
                    <th className="p-4">MARKET CAP</th>
                    <th className="p-4">VOLUME 24H</th>
                    <th className="p-4">1H</th>
                    <th className="p-4">24H</th>
                    <th className="p-4">7D</th>
                    <th className="p-4">30D</th>
                    <th className="p-4">FDV</th>
                  </tr>

                </thead>

                <tbody>

                  {visibleXstocks.map(
                    (
                      asset,
                      index
                    ) => (

                      <tr
                        key={asset.id}
                        className="border-b border-white/5 hover:bg-white/[0.02]"
                      >

                        <td className="p-4 text-zinc-500">
                          {xstocksStart +
                            index +
                            1}
                        </td>

                        <td className="p-4">
                          <div className="font-bold text-white">
                            {asset.name}
                          </div>

                          <div className="text-xs uppercase text-zinc-500">
                            {asset.symbol}
                          </div>
                        </td>

                        <td className="p-4 text-white">
                          {money(
                            asset.priceUsd
                          )}
                        </td>

                        <td className="p-4 text-emerald-400">
                          {compactMoney(
                            asset.marketCapUsd
                          )}
                        </td>

                        <td className="p-4 text-cyan-400">
                          {compactMoney(
                            asset.volume24hUsd
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            asset.change1h
                          )}`}
                        >
                          {pct(
                            asset.change1h
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            asset.change24h
                          )}`}
                        >
                          {pct(
                            asset.change24h
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            asset.change7d
                          )}`}
                        >
                          {pct(
                            asset.change7d
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            asset.change30d
                          )}`}
                        >
                          {pct(
                            asset.change30d
                          )}
                        </td>

                        <td className="p-4 text-zinc-300">
                          {compactMoney(
                            asset.fdvUsd
                          )}
                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">

              <button
                disabled={
                  xstocksPage <= 1
                }
                onClick={() =>
                  setXstocksPage(
                    (p) =>
                      Math.max(
                        1,
                        p - 1
                      )
                  )
                }
                className="border border-white/10 px-4 py-2 disabled:opacity-30"
              >
                ANTERIOR
              </button>

              <span>
                Página{" "}
                {xstocksPage} /{" "}
                {totalXstocksPages}
              </span>

              <button
                disabled={
                  xstocksPage >=
                  totalXstocksPages
                }
                onClick={() =>
                  setXstocksPage(
                    (p) =>
                      Math.min(
                        totalXstocksPages,
                        p + 1
                      )
                  )
                }
                className="border border-white/10 px-4 py-2 disabled:opacity-30"
              >
                PRÓXIMA
              </button>

            </div>

          </section>
        )}

        {activeTab === "wallet" && (
          <section className="border border-white/10 bg-[#071018] p-10">

            <div className="text-xs font-bold tracking-[0.2em] text-cyan-400">
              CARTEIRA
            </div>

            <h2 className="mt-3 text-3xl font-black text-white">
              WALLET INTELLIGENCE
            </h2>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-500">
              Módulo reservado para integração com Etherscan, Solscan e mempool.space.
            </p>

            <div className="mt-6 grid gap-3 md:grid-cols-3">

              <div className="border border-white/10 p-5">
                <div className="text-xs text-zinc-500">
                  ETHEREUM
                </div>

                <div className="mt-2 text-emerald-400">
                  EM BREVE
                </div>
              </div>

              <div className="border border-white/10 p-5">
                <div className="text-xs text-zinc-500">
                  SOLANA
                </div>

                <div className="mt-2 text-emerald-400">
                  EM BREVE
                </div>
              </div>

              <div className="border border-white/10 p-5">
                <div className="text-xs text-zinc-500">
                  MEMPOOL
                </div>

                <div className="mt-2 text-emerald-400">
                  EM BREVE
                </div>
              </div>

            </div>

          </section>
        )}

        {activeTab === "crypto" && (
          <section>

            <div className="mb-5 grid gap-3 md:grid-cols-3">

              <div className="border border-white/10 bg-[#071018] p-5">

                <div className="text-xs tracking-widest text-zinc-500">
                  ATIVOS
                </div>

                <div className="mt-2 text-3xl font-black text-white">
                  {coins.length}
                </div>

              </div>

              <div className="border border-white/10 bg-[#071018] p-5">

                <div className="text-xs tracking-widest text-zinc-500">
                  MARKET DATA
                </div>

                <div className="mt-2 text-xl font-black text-emerald-400">
                  COINGECKO
                </div>

              </div>

              <div className="border border-white/10 bg-[#071018] p-5">

                <div className="text-xs tracking-widest text-zinc-500">
                  STATUS
                </div>

                <div className="mt-2 text-xl font-black text-cyan-400">
                  LIVE
                </div>

              </div>

            </div>

            <div className="mb-4">

              <input
                value={searchCrypto}
                onChange={(e) => {
                  setSearchCrypto(
                    e.target.value
                  );

                  setCryptoPage(1);
                }}
                placeholder="Buscar ativo..."
                className="w-full border border-white/10 bg-[#071018] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-emerald-400/50"
              />

            </div>

            <div className="overflow-x-auto border border-white/10 bg-[#071018]">

              <table className="w-full min-w-[1100px] text-left text-sm">

                <thead className="border-b border-white/10 text-xs tracking-wider text-zinc-500">

                  <tr>
                    <th className="p-4">#</th>
                    <th className="p-4">ATIVO</th>
                    <th className="p-4">PREÇO</th>
                    <th className="p-4">MARKET CAP</th>
                    <th className="p-4">VOLUME 24H</th>
                    <th className="p-4">1H</th>
                    <th className="p-4">24H</th>
                    <th className="p-4">7D</th>
                  </tr>

                </thead>

                <tbody>

                  {visibleCoins.map(
                    (
                      coin,
                      index
                    ) => (

                      <tr
                        key={coin.id}
                        className="border-b border-white/5 hover:bg-white/[0.02]"
                      >

                        <td className="p-4 text-zinc-500">
                          {cryptoStart +
                            index +
                            1}
                        </td>

                        <td className="p-4">

                          <div className="font-bold text-white">
                            {coin.name}
                          </div>

                          <div className="text-xs uppercase text-zinc-500">
                            {coin.symbol}
                          </div>

                        </td>

                        <td className="p-4 text-white">
                          {money(
                            coin.priceUsd
                          )}
                        </td>

                        <td className="p-4 text-emerald-400">
                          {compactMoney(
                            coin.marketCapUsd
                          )}
                        </td>

                        <td className="p-4 text-cyan-400">
                          {compactMoney(
                            coin.volume24hUsd
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            coin.change1h
                          )}`}
                        >
                          {pct(
                            coin.change1h
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            coin.change24h
                          )}`}
                        >
                          {pct(
                            coin.change24h
                          )}
                        </td>

                        <td
                          className={`p-4 ${pctClass(
                            coin.change7d
                          )}`}
                        >
                          {pct(
                            coin.change7d
                          )}
                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">

              <button
                disabled={
                  cryptoPage <= 1
                }
                onClick={() =>
                  setCryptoPage(
                    (p) =>
                      Math.max(
                        1,
                        p - 1
                      )
                  )
                }
                className="border border-white/10 px-4 py-2 disabled:opacity-30"
              >
                ANTERIOR
              </button>

              <span>
                Página{" "}
                {cryptoPage} /{" "}
                {totalCryptoPages}
              </span>

              <button
                disabled={
                  cryptoPage >=
                  totalCryptoPages
                }
                onClick={() =>
                  setCryptoPage(
                    (p) =>
                      Math.min(
                        totalCryptoPages,
                        p + 1
                      )
                  )
                }
                className="border border-white/10 px-4 py-2 disabled:opacity-30"
              >
                PRÓXIMA
              </button>

            </div>

          </section>
        )}

      </div>
    </main>
  );
}
