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

  totalValueLockedUSD?: number | string;
  tvl?: number | string;

  volumeUSD?: number | string;
  volume24h?: number | string;

  [key: string]: unknown;
};

type Xstock = {
  rank: number;
  id: string | null;
  name: string | null;
  symbol: string | null;
  image?: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  change1h: number | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
  circulatingSupply: number | null;
  totalSupply: number | null;
  lastUpdated: string | null;
};

type Tab =
  | "pools"
  | "hash"
  | "xstocks"
  | "wallet"
  | "crypto";

export default function Home() {
  const [activeTab, setActiveTab] =
    useState<Tab>("pools");

  const [coins, setCoins] =
    useState<Coin[]>([]);

  const [pools, setPools] =
    useState<Pool[]>([]);

  const [xstocks, setXstocks] =
    useState<Xstock[]>([]);

  const [loadingCoins, setLoadingCoins] =
    useState(false);

  const [loadingPools, setLoadingPools] =
    useState(false);

  const [loadingXstocks, setLoadingXstocks] =
    useState(false);

  const [errorCoins, setErrorCoins] =
    useState("");

  const [errorPools, setErrorPools] =
    useState("");

  const [errorXstocks, setErrorXstocks] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [xstockSearch, setXstockSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [hashGeneratedAt, setHashGeneratedAt] =
    useState<string | null>(null);

  async function loadCoins() {
    try {
      setLoadingCoins(true);
      setErrorCoins("");

      const response = await fetch(
        "/api/crypto?page=1",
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

      const rawCoins =
        Array.isArray(data)
          ? data
          : Array.isArray(data?.coins)
            ? data.coins
            : Array.isArray(data?.data)
              ? data.data
              : [];

      setCoins(rawCoins);
    } catch (error) {
      console.error(error);

      setErrorCoins(
        "Não foi possível carregar as cotações."
      );

      setCoins([]);
    } finally {
      setLoadingCoins(false);
    }
  }

  async function loadPools() {
    try {
      setLoadingPools(true);
      setErrorPools("");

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
      } else if (
        Array.isArray(data?.pools)
      ) {
        rawPools = data.pools;
      } else if (
        Array.isArray(data?.data?.pools)
      ) {
        rawPools = data.data.pools;
      } else if (
        Array.isArray(data?.result?.pools)
      ) {
        rawPools = data.result.pools;
      } else if (
        Array.isArray(data?.networks)
      ) {
        rawPools =
          data.networks.flatMap(
            (network: any) =>
              Array.isArray(network?.pools)
                ? network.pools.map(
                    (pool: any) => ({
                      ...pool,
                      network:
                        pool?.network ??
                        network?.network ??
                        "Ethereum",
                      chainId:
                        pool?.chainId ??
                        network?.chainId,
                    })
                  )
                : []
          );
      }

      const normalizedPools: Pool[] =
        rawPools.map(
          (pool: any) => {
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
              pool?.tvl ??
              pool?.totalValueLockedUSD ??
              pool?.totalValueLockedUsd ??
              pool?.totalValueLocked ??
              pool?.liquidityUSD ??
              pool?.liquidityUsd ??
              null;

            const volume =
              pool?.volume24h ??
              pool?.volume24hUSD ??
              pool?.volume24hUsd ??
              pool?.volumeUSD ??
              pool?.volumeUsd ??
              null;

            return {
              id:
                pool?.id ??
                pool?.address ??
                pool?.poolAddress,

              name:
                pool?.name ??
                pair,

              pair,

              symbol:
                pool?.symbol,

              token0: {
                symbol:
                  token0?.symbol ??
                  token0?.ticker,

                name:
                  token0?.name,
              },

              token1: {
                symbol:
                  token1?.symbol ??
                  token1?.ticker,

                name:
                  token1?.name,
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
                pool?.fee,

              totalValueLockedUSD:
                tvl,

              tvl,

              volumeUSD:
                pool?.volumeUSD ??
                volume,

              volume24h:
                volume,
            };
          }
        );

      console.log(
        "Pools carregadas:",
        normalizedPools.length
      );

      setPools(normalizedPools);
    } catch (error) {
      console.error(
        "Erro ao carregar pools:",
        error
      );

      setErrorPools(
        "Não foi possível carregar as pools."
      );

      setPools([]);
    } finally {
      setLoadingPools(false);
    }
  }

  async function loadXstocks() {
    try {
      setLoadingXstocks(true);
      setErrorXstocks("");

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

      const assets =
        Array.isArray(data?.assets)
          ? data.assets
          : [];

      setXstocks(assets);
    } catch (error) {
      console.error(error);

      setErrorXstocks(
        "Não foi possível carregar os xStocks."
      );

      setXstocks([]);
    } finally {
      setLoadingXstocks(false);
    }
  }

  useEffect(() => {
    loadCoins();
    loadPools();
    loadXstocks();
  }, []);

  function generateHashReport() {
    setHashGeneratedAt(
      new Date().toISOString()
    );

    setActiveTab("hash");

    loadCoins();
    loadPools();
  }

  const filteredCoins =
    coins.filter((coin) => {
      const text =
        (
          coin.name +
          " " +
          coin.symbol
        ).toLowerCase();

      return text.includes(
        search.toLowerCase()
      );
    });

  const filteredXstocks =
    xstocks.filter((asset) => {
      const text =
        (
          asset.name ?? ""
        ) +
        " " +
        (
          asset.symbol ?? ""
        );

      return text
        .toLowerCase()
        .includes(
          xstockSearch.toLowerCase()
        );
    });

  const perPage = 25;

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        filteredCoins.length /
          perPage
      )
    );

  const safePage =
    Math.min(
      page,
      totalPages
    );

  const visibleCoins =
    filteredCoins.slice(
      (safePage - 1) *
        perPage,
      safePage *
        perPage
    );

  function formatMoney(
    value: number | null
  ) {
    if (
      value == null ||
      Number.isNaN(value)
    ) {
      return "—";
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }
    ).format(value);
  }

  function formatCompactMoney(
    value:
      | number
      | string
      | null
      | undefined
  ) {
    if (
      value == null ||
      Number.isNaN(Number(value))
    ) {
      return "—";
    }

    return new Intl.NumberFormat(
      "en-US",
      {
        style: "currency",
        currency: "USD",
        notation: "compact",
        maximumFractionDigits: 2,
      }
    ).format(Number(value));
  }

  function formatPercent(
    value: number | null
  ) {
    if (
      value == null ||
      Number.isNaN(value)
    ) {
      return "—";
    }

    const sign =
      value >= 0 ? "+" : "";

    return (
      sign +
      value.toFixed(2) +
      "%"
    );
  }

  return (
    <main className="app-shell">

      <header className="app-header">

        <div>
          <div className="brand">
            DeFi.Punks™
          </div>

          <div className="brand-subtitle">
            INSTITUTIONAL DESK
          </div>
        </div>

        <div className="header-status">
          ● NEO™ ONLINE
        </div>

      </header>

      <nav className="main-nav">

        <button
          className={
            activeTab === "pools"
              ? "active"
              : ""
          }
          onClick={() =>
            setActiveTab("pools")
          }
        >
          Pools
        </button>

        <button
          className={
            activeTab === "hash"
              ? "active"
              : ""
          }
          onClick={() =>
            setActiveTab("hash")
          }
        >
          Hash Report
        </button>

        <button
          className={
            activeTab === "xstocks"
              ? "active"
              : ""
          }
          onClick={() =>
            setActiveTab("xstocks")
          }
        >
          Xstocks
        </button>

        <button
          className={
            activeTab === "wallet"
              ? "active"
              : ""
          }
          onClick={() =>
            setActiveTab("wallet")
          }
        >
          Carteira
        </button>

        <button
          className={
            activeTab === "crypto"
              ? "active"
              : ""
          }
          onClick={() =>
            setActiveTab("crypto")
          }
        >
          Cotações
        </button>

      </nav>

      {activeTab === "pools" && (
        <section className="dashboard-section">

          <div className="section-title">
            POOL RADAR
          </div>

          <div className="section-description">
            Uniswap V3 · The Graph
          </div>

          <div className="hash-actions">
            <button
              className="primary-button"
              onClick={loadPools}
            >
              ATUALIZAR POOLS
            </button>
          </div>

          {loadingPools ? (
            <div className="empty-state">
              CARREGANDO POOLS...
            </div>
          ) : errorPools ? (
            <div className="empty-state">
              {errorPools}
            </div>
          ) : pools.length === 0 ? (
            <div className="empty-state">
              Nenhuma pool disponível.
            </div>
          ) : (
            <div className="pool-grid">

              {pools
                .slice(0, 50)
                .map(
                  (pool, index) => (
                    <div
                      className="pool-card"
                      key={
                        pool.id ??
                        index
                      }
                    >

                      <div className="pool-card-title">
                        {pool.pair ??
                          pool.name ??
                          "POOL"}
                      </div>

                      <div className="pool-card-meta">
                        {pool.dex ??
                          "Uniswap"}{" "}
                        ·{" "}
                        {pool.network ??
                          "Ethereum"}
                      </div>

                      <div className="pool-card-value">
                        {formatCompactMoney(
                          pool.tvl
                        )}
                      </div>

                      <div className="pool-card-meta">
                        TVL
                      </div>

                    </div>
                  )
                )}

            </div>
          )}

        </section>
      )}

      {activeTab === "hash" && (
        <section className="dashboard-section">

          <div className="hash-actions">

            <button
              className="primary-button"
              onClick={
                generateHashReport
              }
            >
              GERAR HASH REPORT
            </button>

            {hashGeneratedAt && (
              <span className="hash-generated">
                LIVE DATA
              </span>
            )}

          </div>

          <HashReport
            pools={pools}
            coins={coins}
          />

        </section>
      )}

      {activeTab === "xstocks" && (
        <section className="dashboard-section">

          <div className="section-title">
            XSTOCKS
          </div>

          <div className="section-description">
            TOKENIZED STOCKS · RWA MARKET
          </div>

          <div className="crypto-toolbar">

            <input
              value={xstockSearch}
              onChange={(event) =>
                setXstockSearch(
                  event.target.value
                )
              }
              placeholder="Buscar xStock..."
            />

            <button
              onClick={
                loadXstocks
              }
            >
              ATUALIZAR
            </button>

          </div>

          {loadingXstocks ? (
            <div className="empty-state">
              CARREGANDO XSTOCKS...
            </div>
          ) : errorXstocks ? (
            <div className="empty-state">
              {errorXstocks}
            </div>
          ) : (
            <div className="crypto-table">

              <div className="crypto-row crypto-head">
                <span>RANK</span>
                <span>ATIVO</span>
                <span>PREÇO</span>
                <span>1H</span>
                <span>24H</span>
                <span>7D</span>
                <span>MARKET CAP</span>
                <span>VOLUME</span>
              </div>

              {filteredXstocks.map(
                (asset) => (
                  <div
                    className="crypto-row"
                    key={
                      asset.id ??
                      asset.symbol ??
                      asset.rank
                    }
                  >

                    <span>
                      #{asset.rank}
                    </span>

                    <span>
                      <b>
                        {asset.name ??
                          "—"}
                      </b>{" "}
                      <small>
                        {asset.symbol ??
                          "—"}
                      </small>
                    </span>

                    <span>
                      {formatMoney(
                        asset.priceUsd
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        asset.change1h
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        asset.change24h
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        asset.change7d
                      )}
                    </span>

                    <span>
                      {formatCompactMoney(
                        asset.marketCapUsd
                      )}
                    </span>

                    <span>
                      {formatCompactMoney(
                        asset.volume24hUsd
                      )}
                    </span>

                  </div>
                )
              )}

            </div>
          )}

        </section>
      )}

      {activeTab === "wallet" && (
        <section className="dashboard-section">

          <div className="section-title">
            CARTEIRA
          </div>

          <div className="section-description">
            ETHERSCAN · SOLSCAN · MEMPOOL
          </div>

          <div className="empty-state">
            MÓDULO DE CARTEIRA EM CONSTRUÇÃO.
          </div>

        </section>
      )}

      {activeTab === "crypto" && (
        <section className="dashboard-section">

          <div className="section-title">
            COTAÇÕES
          </div>

          <div className="section-description">
            LIVE MARKET · COINGECKO
          </div>

          <div className="crypto-toolbar">

            <input
              value={search}
              onChange={(event) => {
                setSearch(
                  event.target.value
                );
                setPage(1);
              }}
              placeholder="Buscar ativo..."
            />

            <button
              onClick={
                loadCoins
              }
            >
              ATUALIZAR
            </button>

          </div>

          {loadingCoins ? (
            <div className="empty-state">
              CARREGANDO COTAÇÕES...
            </div>
          ) : errorCoins ? (
            <div className="empty-state">
              {errorCoins}
            </div>
          ) : (
            <div className="crypto-table">

              <div className="crypto-row crypto-head">
                <span>RANK</span>
                <span>ATIVO</span>
                <span>PREÇO</span>
                <span>1H</span>
                <span>24H</span>
                <span>7D</span>
                <span>MARKET CAP</span>
                <span>VOLUME</span>
              </div>

              {visibleCoins.map(
                (coin) => (
                  <div
                    className="crypto-row"
                    key={coin.id}
                  >

                    <span>
                      #{coin.rank}
                    </span>

                    <span>
                      <b>
                        {coin.name}
                      </b>{" "}
                      <small>
                        {coin.symbol.toUpperCase()}
                      </small>
                    </span>

                    <span>
                      {formatMoney(
                        coin.priceUsd
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        coin.change1h
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        coin.change24h
                      )}
                    </span>

                    <span>
                      {formatPercent(
                        coin.change7d
                      )}
                    </span>

                    <span>
                      {formatCompactMoney(
                        coin.marketCapUsd
                      )}
                    </span>

                    <span>
                      {formatCompactMoney(
                        coin.volume24hUsd
                      )}
                    </span>

                  </div>
                )
              )}

            </div>
          )}

          <div className="pagination">

            <button
              disabled={
                safePage <= 1
              }
              onClick={() =>
                setPage(
                  (value) =>
                    Math.max(
                      1,
                      value - 1
                    )
                )
              }
            >
              ←
            </button>

            <span>
              Página {safePage} de{" "}
              {totalPages}
            </span>

            <button
              disabled={
                safePage >=
                totalPages
              }
              onClick={() =>
                setPage(
                  (value) =>
                    Math.min(
                      totalPages,
                      value + 1
                    )
                )
              }
            >
              →
            </button>

          </div>

        </section>
      )}

    </main>
  );
}
