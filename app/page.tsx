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

type RobinhoodAsset = {
  symbol: string | null;
  name: string | null;
  status: string | null;
  contractAddress: string | null;
  chainId: number | null;
  network: string | null;
  decimals: number | null;
  isin: string | null;
  multiplier: string | null;
  logoUrl: string | null;
};

type RobinhoodResponse = {
  source: string;
  status: string;
  network: string;
  chainId: number;
  page: number;
  limit: number;
  totalAssets: number;
  totalPages: number;
  assets: RobinhoodAsset[];
};

const tabs = [
  "Pools",
  "Hash Report",
  "DEX Intelligence",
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

function formatChange(value: number | null) {
  if (value === null || value === undefined) return "—";

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function Change({ value }: { value: number | null }) {
  if (value === null || value === undefined) {
    return <span>—</span>;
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

  // ROBINHOOD
  const [robinhoodAssets, setRobinhoodAssets] = useState<
    RobinhoodAsset[]
  >([]);
  const [robinhoodLoading, setRobinhoodLoading] = useState(false);
  const [robinhoodError, setRobinhoodError] = useState("");
  const [robinhoodPage, setRobinhoodPage] = useState(1);
  const [robinhoodTotalPages, setRobinhoodTotalPages] = useState(1);
  const [robinhoodTotalAssets, setRobinhoodTotalAssets] = useState(0);
  const [robinhoodSearch, setRobinhoodSearch] = useState("");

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

  async function loadRobinhood(currentPage = robinhoodPage) {
    try {
      setRobinhoodLoading(true);
      setRobinhoodError("");

      const response = await fetch(
        `/api/robinhood?page=${currentPage}&limit=10`,
        {
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error("Erro ao carregar Robinhood");
      }

      const data: RobinhoodResponse = await response.json();

      setRobinhoodAssets(data.assets || []);
      setRobinhoodTotalPages(data.totalPages || 1);
      setRobinhoodTotalAssets(data.totalAssets || 0);
    } catch (err) {
      console.error(err);
      setRobinhoodError(
        "Não foi possível carregar os ativos da Robinhood."
      );
    } finally {
      setRobinhoodLoading(false);
    }
  }

  useEffect(() => {
    loadCoins(page);
  }, [page]);

  useEffect(() => {
    if (activeTab === "DEX Intelligence") {
      loadRobinhood(robinhoodPage);
    }
  }, [activeTab, robinhoodPage]);

  const filteredCoins = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return coins;

    return coins.filter(
      (coin) =>
        coin.name.toLowerCase().includes(term) ||
        coin.symbol.toLowerCase().includes(term)
    );
  }, [coins, search]);

  const filteredRobinhoodAssets = useMemo(() => {
    const term = robinhoodSearch.trim().toLowerCase();

    if (!term) return robinhoodAssets;

    return robinhoodAssets.filter(
      (asset) =>
        asset.name?.toLowerCase().includes(term) ||
        asset.symbol?.toLowerCase().includes(term) ||
        asset.isin?.toLowerCase().includes(term)
    );
  }, [robinhoodAssets, robinhoodSearch]);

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

                if (activeTab === "DEX Intelligence") {
                  loadRobinhood(robinhoodPage);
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

            {/* STATUS */}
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

            {/* PAGINAÇÃO */}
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

        {/* DEX INTELLIGENCE */}
        {activeTab === "DEX Intelligence" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="text-xs tracking-[0.25em] text-cyan-400">
                  TOKENIZED ASSETS
                </div>

                <h2 className="mt-1 text-2xl font-bold">
                  Robinhood Chain
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Ativos tokenizados disponíveis na Robinhood Chain.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={robinhoodSearch}
                  onChange={(e) => setRobinhoodSearch(e.target.value)}
                  placeholder="Buscar ativo..."
                  className="w-full rounded border border-cyan-400/20 bg-black/40 px-4 py-2 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/60 sm:w-64"
                />

                <div className="rounded border border-white/10 bg-white/[0.02] px-4 py-2 text-xs text-slate-400">
                  {robinhoodTotalAssets} ativos
                </div>
              </div>
            </div>

            {/* ROBINHOOD STATUS */}
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span>
                Fonte:{" "}
                <strong className="text-cyan-400">Robinhood</strong>
              </span>

              <span>
                Rede:{" "}
                <strong className="text-white">Robinhood Chain</strong>
              </span>

              <span>
                Chain ID:{" "}
                <strong className="text-white">4663</strong>
              </span>

              <span>
                Página{" "}
                <strong className="text-cyan-400">
                  {robinhoodPage}
                </strong>{" "}
                de {robinhoodTotalPages}
              </span>
            </div>

            {robinhoodLoading && (
              <div className="rounded border border-cyan-400/20 bg-cyan-400/5 p-8 text-center text-sm text-cyan-300">
                CARREGANDO ATIVOS DA ROBINHOOD...
              </div>
            )}

            {robinhoodError && (
              <div className="rounded border border-red-400/30 bg-red-400/5 p-6 text-center text-sm text-red-300">
                {robinhoodError}
              </div>
            )}

            {!robinhoodLoading && !robinhoodError && (
              <div className="overflow-hidden rounded-lg border border-cyan-400/15 bg-[#080b11]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1000px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.025] text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
                        <th className="px-4 py-4">Ativo</th>
                        <th className="px-4 py-4">Nome</th>
                        <th className="px-4 py-4">Status</th>
                        <th className="px-4 py-4">Contrato</th>
                        <th className="px-4 py-4">ISIN</th>
                        <th className="px-4 py-4 text-right">
                          Decimais
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRobinhoodAssets.map((asset, index) => (
                        <tr
                          key={`${asset.contractAddress}-${index}`}
                          className="border-b border-white/[0.06] transition hover:bg-cyan-400/[0.035]"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {asset.logoUrl ? (
                                <img
                                  src={asset.logoUrl}
                                  alt={asset.symbol ?? ""}
                                  className="h-8 w-8 rounded-full"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-full border border-white/10" />
                              )}

                              <div>
                                <div className="font-bold text-cyan-300">
                                  {asset.symbol ?? "—"}
                                </div>

                                <div className="text-[10px] text-slate-600">
                                  Robinhood Token
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4 font-semibold text-white">
                            {asset.name ?? "—"}
                          </td>

                          <td className="px-4 py-4">
                            <span className="rounded border border-emerald-400/20 bg-emerald-400/5 px-2 py-1 text-[10px] font-bold text-emerald-400">
                              ATIVO
                            </span>
                          </td>

                          <td className="px-4 py-4 font-mono text-xs text-slate-400">
                            {asset.contractAddress
                              ? `${asset.contractAddress.slice(
                                  0,
                                  8
                                )}...${asset.contractAddress.slice(-6)}`
                              : "—"}
                          </td>

                          <td className="px-4 py-4 font-mono text-xs text-slate-400">
                            {asset.isin ?? "—"}
                          </td>

                          <td className="px-4 py-4 text-right font-mono text-slate-300">
                            {asset.decimals ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredRobinhoodAssets.length === 0 && (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Nenhum ativo encontrado.
                  </div>
                )}
              </div>
            )}

            {/* PAGINAÇÃO ROBINHOOD */}
            <div className="mt-5 flex items-center justify-between">
              <button
                disabled={robinhoodPage === 1 || robinhoodLoading}
                onClick={() =>
                  setRobinhoodPage((current) =>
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
                  {robinhoodPage}
                </span>{" "}
                / {robinhoodTotalPages}
              </div>

              <button
                disabled={
                  robinhoodPage >= robinhoodTotalPages ||
                  robinhoodLoading
                }
                onClick={() =>
                  setRobinhoodPage((current) => current + 1)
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
          activeTab !== "DEX Intelligence" && (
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
