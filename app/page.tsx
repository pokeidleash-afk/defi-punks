"use client";

import { useEffect, useMemo, useState } from "react";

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

type ApiResponse = {
  source: string;
  updatedAt: string;
  page: number;
  perPage: number;
  hasNext: boolean;
  coins: Coin[];
};

type Xstock = {
  rank: number;
  id: string | null;
  name: string | null;
  symbol: string | null;
  image: string | null;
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

type XstocksResponse = {
  source: string;
  status: string;
  market: string;
  category: string;
  page: number;
  perPage: number;
  total: number;
  updatedAt: string;
  assets: Xstock[];
};

const tabs = [
  "Pools",
  "Hash Report",
  "Xstocks",
  "Carteira",
  "Cotações",
];

function formatUsd(value: number | null) {
  if (value === null || value === undefined) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

function formatCompactUsd(value: number | null) {
  if (value === null || value === undefined) return "—";

  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }

  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }

  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }

  return `$${value.toFixed(2)}`;
}

function formatNumber(value: number | null) {
  if (value === null || value === undefined) return "—";

  return new Intl.NumberFormat("en-US").format(value);
}

function formatChange(value: number | null) {
  if (value === null || value === undefined) return "—";

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function Change({ value }: { value: number | null }) {
  if (value === null || value === undefined) {
    return <span className="text-slate-600">—</span>;
  }

  return (
    <span className={value >= 0 ? "text-emerald-400" : "text-red-400"}>
      {formatChange(value)}
    </span>
  );
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("Cotações");

  // COINGECKO
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");

  // XSTOCKS
  const [xstocks, setXstocks] = useState<Xstock[]>([]);
  const [xstocksLoading, setXstocksLoading] = useState(false);
  const [xstocksError, setXstocksError] = useState("");
  const [xstocksSearch, setXstocksSearch] = useState("");
  const [xstocksPage, setXstocksPage] = useState(1);
  const [xstocksUpdatedAt, setXstocksUpdatedAt] = useState("");

  async function loadCoins(currentPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`/api/crypto?page=${currentPage}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar CoinGecko");
      }

      const data: ApiResponse = await response.json();

      setCoins(data.coins || []);
      setHasNext(Boolean(data.hasNext));
      setUpdatedAt(data.updatedAt || "");
    } catch (err) {
      console.error(err);
      setError("Não foi possível carregar os dados da CoinGecko.");
    } finally {
      setLoading(false);
    }
  }

  async function loadXstocks(currentPage = xstocksPage) {
    try {
      setXstocksLoading(true);
      setXstocksError("");

      const response = await fetch(
        `/api/xstocks?page=${currentPage}&perPage=250`,
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Erro ao carregar Xstocks");
      }

      const data: XstocksResponse = await response.json();

      setXstocks(data.assets || []);
      setXstocksUpdatedAt(data.updatedAt || "");
    } catch (err) {
      console.error(err);
      setXstocksError(
        "Não foi possível carregar os dados de Xstocks."
      );
    } finally {
      setXstocksLoading(false);
    }
  }

  useEffect(() => {
    loadCoins(page);
  }, [page]);

  useEffect(() => {
    if (activeTab === "Xstocks") {
      loadXstocks(xstocksPage);
    }
  }, [activeTab, xstocksPage]);

  const filteredCoins = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return coins;

    return coins.filter(
      (coin) =>
        coin.name.toLowerCase().includes(term) ||
        coin.symbol.toLowerCase().includes(term)
    );
  }, [coins, search]);

  const filteredXstocks = useMemo(() => {
    const term = xstocksSearch.trim().toLowerCase();

    if (!term) return xstocks;

    return xstocks.filter(
      (asset) =>
        asset.name?.toLowerCase().includes(term) ||
        asset.symbol?.toLowerCase().includes(term) ||
        asset.id?.toLowerCase().includes(term)
    );
  }, [xstocks, xstocksSearch]);

  const xstocksMarketCap = useMemo(() => {
    return xstocks.reduce(
      (total, asset) => total + (asset.marketCapUsd ?? 0),
      0
    );
  }, [xstocks]);

  const xstocksVolume = useMemo(() => {
    return xstocks.reduce(
      (total, asset) => total + (asset.volume24hUsd ?? 0),
      0
    );
  }, [xstocks]);

  return (
    <main className="min-h-screen bg-[#05070b] text-white">
      <div className="mx-auto max-w-[1600px] px-4 py-5 md:px-8">
        {/* HEADER */}
        <header className="mb-6 flex flex-col gap-4 border-b border-cyan-400/20 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-xs tracking-[0.35em] text-cyan-400">
              DEFI.PUNKS™
            </div>

            <h1 className="mt-1 text-3xl font-black tracking-wide md:text-4xl">
              POOL RADAR
            </h1>

            <p className="mt-1 text-xs text-slate-500">
              Crypto intelligence terminal
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded border border-emerald-400/30 bg-emerald-400/5 px-3 py-2 text-xs text-emerald-400">
              ● SISTEMA ONLINE
            </div>

            <button
              onClick={() => {
                if (activeTab === "Cotações") {
                  loadCoins(page);
                }

                if (activeTab === "Xstocks") {
                  loadXstocks(xstocksPage);
                }
              }}
              className="rounded border border-cyan-400/30 px-4 py-2 text-xs font-bold tracking-wider text-cyan-300 transition hover:bg-cyan-400/10"
            >
              ↻ ATUALIZAR
            </button>
          </div>
        </header>

        {/* TABS */}
        <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-white/10 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap rounded px-4 py-2 text-xs font-bold tracking-wider transition ${
                activeTab === tab
                  ? "bg-cyan-400 text-black"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        {/* COTAÇÕES */}
        {activeTab === "Cotações" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="text-xs tracking-[0.25em] text-cyan-400">
                  MARKET DATA
                </div>

                <h2 className="mt-1 text-2xl font-bold">
                  Cotações Globais
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Principais ativos por capitalização de mercado.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar moeda..."
                  className="w-full rounded border border-cyan-400/20 bg-black/40 px-4 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60 sm:w-64"
                />

                <div className="rounded border border-white/10 bg-white/[0.02] px-4 py-2 text-xs text-slate-400">
                  {filteredCoins.length} ativos
                </div>
              </div>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span>
                Fonte:{" "}
                <strong className="text-cyan-400">CoinGecko</strong>
              </span>

              {updatedAt && (
                <span>
                  Atualizado:{" "}
                  {new Date(updatedAt).toLocaleTimeString("pt-BR")}
                </span>
              )}

              <span>250 ativos por página</span>
            </div>

            {loading && (
              <div className="rounded border border-cyan-400/20 bg-cyan-400/5 p-8 text-center text-sm text-cyan-300">
                CARREGANDO DADOS DA COINGECKO...
              </div>
            )}

            {error && (
              <div className="rounded border border-red-400/30 bg-red-400/5 p-6 text-center text-sm text-red-300">
                {error}
              </div>
            )}

            {!loading && !error && (
              <div className="overflow-hidden rounded-lg border border-cyan-400/15 bg-[#080b11]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1100px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.025] text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
                        <th className="px-4 py-4">Rank</th>
                        <th className="px-4 py-4">Moeda</th>
                        <th className="px-4 py-4 text-right">Preço</th>
                        <th className="px-4 py-4 text-right">
                          Market Cap
                        </th>
                        <th className="px-4 py-4 text-right">
                          Volume 24H
                        </th>
                        <th className="px-4 py-4 text-right">1H</th>
                        <th className="px-4 py-4 text-right">24H</th>
                        <th className="px-4 py-4 text-right">7D</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredCoins.map((coin) => (
                        <tr
                          key={coin.id}
                          className="border-b border-white/[0.06] transition hover:bg-cyan-400/[0.035]"
                        >
                          <td className="px-4 py-4 text-slate-500">
                            #{coin.rank}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {coin.image ? (
                                <img
                                  src={coin.image}
                                  alt={coin.name}
                                  className="h-8 w-8 rounded-full"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-full border border-white/10" />
                              )}

                              <div>
                                <div className="font-semibold text-white">
                                  {coin.name}
                                </div>

                                <div className="text-[10px] uppercase tracking-wider text-slate-500">
                                  {coin.symbol}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-white">
                            {formatUsd(coin.priceUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-300">
                            {formatCompactUsd(coin.marketCapUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-400">
                            {formatCompactUsd(coin.volume24hUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono">
                            <Change value={coin.change1h} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono font-semibold">
                            <Change value={coin.change24h} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono">
                            <Change value={coin.change7d} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredCoins.length === 0 && (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Nenhuma moeda encontrada.
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <button
                disabled={page === 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded border border-white/10 px-4 py-2 text-xs font-bold text-slate-400 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
              >
                ← ANTERIOR
              </button>

              <div className="text-xs text-slate-500">
                Página{" "}
                <span className="font-bold text-cyan-400">{page}</span>
              </div>

              <button
                disabled={!hasNext || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded border border-cyan-400/20 px-4 py-2 text-xs font-bold text-cyan-400 transition hover:bg-cyan-400/5 disabled:cursor-not-allowed disabled:opacity-30"
              >
                PRÓXIMA →
              </button>
            </div>
          </section>
        )}

        {/* XSTOCKS */}
        {activeTab === "Xstocks" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="text-xs tracking-[0.25em] text-cyan-400">
                  TOKENIZED REAL-WORLD ASSETS
                </div>

                <h2 className="mt-1 text-2xl font-bold">
                  Xstocks Market
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Ações e ETFs tokenizados do ecossistema xStocks.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={xstocksSearch}
                  onChange={(e) => setXstocksSearch(e.target.value)}
                  placeholder="Buscar ação ou ETF..."
                  className="w-full rounded border border-cyan-400/20 bg-black/40 px-4 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60 sm:w-72"
                />

                <div className="rounded border border-white/10 bg-white/[0.02] px-4 py-2 text-xs text-slate-400">
                  {filteredXstocks.length} ativos
                </div>
              </div>
            </div>

            {/* XSTOCKS SUMMARY */}
            <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-cyan-400/15 bg-[#080b11] p-5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
                  Market Cap Xstocks
                </div>

                <div className="mt-2 text-2xl font-black text-cyan-300">
                  {formatCompactUsd(xstocksMarketCap)}
                </div>
              </div>

              <div className="rounded-lg border border-cyan-400/15 bg-[#080b11] p-5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
                  Volume 24H
                </div>

                <div className="mt-2 text-2xl font-black text-white">
                  {formatCompactUsd(xstocksVolume)}
                </div>
              </div>

              <div className="rounded-lg border border-cyan-400/15 bg-[#080b11] p-5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
                  Ativos
                </div>

                <div className="mt-2 text-2xl font-black text-white">
                  {xstocks.length}
                </div>
              </div>

              <div className="rounded-lg border border-cyan-400/15 bg-[#080b11] p-5">
                <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500">
                  Redes
                </div>

                <div className="mt-2 text-lg font-black text-white">
                  Ethereum · Solana · L2s
                </div>
              </div>
            </div>

            {/* XSTOCKS STATUS */}
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span>
                Fonte:{" "}
                <strong className="text-cyan-400">
                  CoinGecko
                </strong>
              </span>

              <span>
                Categoria:{" "}
                <strong className="text-white">
                  xstocks-ecosystem
                </strong>
              </span>

              {xstocksUpdatedAt && (
                <span>
                  Atualizado:{" "}
                  {new Date(xstocksUpdatedAt).toLocaleTimeString(
                    "pt-BR"
                  )}
                </span>
              )}
            </div>

            {xstocksLoading && (
              <div className="rounded border border-cyan-400/20 bg-cyan-400/5 p-8 text-center text-sm text-cyan-300">
                CARREGANDO MERCADO XSTOCKS...
              </div>
            )}

            {xstocksError && (
              <div className="rounded border border-red-400/30 bg-red-400/5 p-6 text-center text-sm text-red-300">
                {xstocksError}
              </div>
            )}

            {!xstocksLoading && !xstocksError && (
              <div className="overflow-hidden rounded-lg border border-cyan-400/15 bg-[#080b11]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1500px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.025] text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
                        <th className="px-4 py-4">#</th>
                        <th className="px-4 py-4">Ativo</th>
                        <th className="px-4 py-4 text-right">
                          Preço
                        </th>
                        <th className="px-4 py-4 text-right">
                          Market Cap
                        </th>
                        <th className="px-4 py-4 text-right">
                          Volume 24H
                        </th>
                        <th className="px-4 py-4 text-right">
                          1H
                        </th>
                        <th className="px-4 py-4 text-right">
                          24H
                        </th>
                        <th className="px-4 py-4 text-right">
                          7D
                        </th>
                        <th className="px-4 py-4 text-right">
                          30D
                        </th>
                        <th className="px-4 py-4 text-right">
                          FDV
                        </th>
                        <th className="px-4 py-4 text-right">
                          Supply
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredXstocks.map((asset) => (
                        <tr
                          key={asset.id ?? asset.symbol}
                          className="border-b border-white/[0.06] transition hover:bg-cyan-400/[0.035]"
                        >
                          <td className="px-4 py-4 text-slate-500">
                            #{asset.rank}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {asset.image ? (
                                <img
                                  src={asset.image}
                                  alt={asset.name ?? ""}
                                  className="h-9 w-9 rounded-full"
                                />
                              ) : (
                                <div className="h-9 w-9 rounded-full border border-white/10" />
                              )}

                              <div>
                                <div className="font-bold text-white">
                                  {asset.name ?? "—"}
                                </div>

                                <div className="text-[10px] uppercase tracking-wider text-cyan-400">
                                  {asset.symbol ?? "—"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-right font-mono font-semibold text-white">
                            {formatUsd(asset.priceUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-cyan-300">
                            {formatCompactUsd(asset.marketCapUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-400">
                            {formatCompactUsd(asset.volume24hUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono">
                            <Change value={asset.change1h} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono font-semibold">
                            <Change value={asset.change24h} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono">
                            <Change value={asset.change7d} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono">
                            <Change value={asset.change30d} />
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-300">
                            {formatCompactUsd(asset.fdvUsd)}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-500">
                            {formatNumber(
                              asset.circulatingSupply
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredXstocks.length === 0 && (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Nenhum Xstock encontrado.
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <button
                disabled={xstocksPage === 1 || xstocksLoading}
                onClick={() =>
                  setXstocksPage((current) =>
                    Math.max(1, current - 1)
                  )
                }
                className="rounded border border-white/10 px-4 py-2 text-xs font-bold text-slate-400 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
              >
                ← ANTERIOR
              </button>

              <div className="text-xs text-slate-500">
                Página{" "}
                <span className="font-bold text-cyan-400">
                  {xstocksPage}
                </span>
              </div>

              <button
                disabled={
                  xstocksLoading ||
                  xstocks.length < 250
                }
                onClick={() =>
                  setXstocksPage((current) => current + 1)
                }
                className="rounded border border-cyan-400/20 px-4 py-2 text-xs font-bold text-cyan-400 transition hover:bg-cyan-400/5 disabled:cursor-not-allowed disabled:opacity-30"
              >
                PRÓXIMA →
              </button>
            </div>
          </section>
        )}

        {/* OUTRAS ABAS */}
        {activeTab !== "Cotações" &&
          activeTab !== "Xstocks" && (
            <section className="rounded-lg border border-cyan-400/15 bg-[#080b11] p-10 text-center">
              <div className="text-xs tracking-[0.3em] text-cyan-400">
                {activeTab.toUpperCase()}
              </div>

              <h2 className="mt-3 text-2xl font-bold">
                Módulo em construção
              </h2>

              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">
                Este módulo será conectado às fontes de dados reais do
                DeFi.Punks nas próximas etapas.
              </p>
            </section>
          )}
      </div>
    </main>
  );
}
