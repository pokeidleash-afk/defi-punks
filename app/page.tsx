"use client";

import { useEffect, useState } from "react";

type Asset = {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number | null;
  change24h: number | null;
};

type CryptoResponse = {
  source: string;
  updatedAt: string;
  assets: Asset[];
  error?: string;
};

const tabs = [
  { id: "pools", label: "POOLS" },
  { id: "report", label: "HASH REPORT" },
  { id: "dex", label: "DEX INTELLIGENCE" },
  { id: "wallet", label: "CARTEIRA" },
  { id: "crypto", label: "COTAÇÕES" },
];

function formatUsd(value: number | null) {
  if (value === null) return "--";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value < 1 ? 4 : 2,
  }).format(value);
}

function formatPercent(value: number | null) {
  if (value === null) return "--";

  const sign = value >= 0 ? "+" : "";

  return `${sign}${value.toFixed(2)}%`;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState("pools");

  const [crypto, setCrypto] = useState<CryptoResponse | null>(null);
  const [loadingCrypto, setLoadingCrypto] = useState(false);
  const [cryptoError, setCryptoError] = useState("");

  async function loadCrypto() {
    try {
      setLoadingCrypto(true);
      setCryptoError("");

      const response = await fetch("/api/crypto", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Erro ao consultar a API.");
      }

      const data: CryptoResponse = await response.json();

      setCrypto(data);
    } catch (error) {
      console.error(error);
      setCryptoError("Não foi possível carregar as cotações.");
    } finally {
      setLoadingCrypto(false);
    }
  }

  useEffect(() => {
    if (activeTab === "crypto") {
      loadCrypto();
    }
  }, [activeTab]);

  return (
    <main className="min-h-screen bg-[#070a0d] text-[#c8d8e8]">
      <div className="mx-auto min-h-screen max-w-[1500px] px-4 py-4 md:px-8">
        {/* HEADER */}
        <header className="mb-6 border-b border-[#1c2733] pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="font-mono text-xs tracking-[0.35em] text-[#00ff88]">
                DEFI.PUNKS™
              </div>

              <h1 className="mt-1 text-2xl font-black tracking-wider text-white md:text-3xl">
                POOL RADAR
              </h1>

              <p className="mt-1 text-sm text-[#7a90a2]">
                Liquidez • DEX Intelligence • Wallet Intelligence • Market Data
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-2 w-2 animate-pulse rounded-full bg-[#00ff88]" />

              <span className="font-mono text-xs text-[#00ff88]">
                SYSTEM ONLINE
              </span>
            </div>
          </div>

          {/* NAV */}
          <nav className="mt-5 flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`border px-4 py-2 font-mono text-xs tracking-wider transition ${
                    active
                      ? "border-[#00ff88] bg-[#00ff88]/10 text-[#00ff88]"
                      : "border-[#1c2733] bg-[#0a1016] text-[#7a90a2] hover:border-[#00ff88]/50 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* POOLS */}
        {activeTab === "pools" && (
          <section>
            <div className="mb-5">
              <div className="font-mono text-xs text-[#00ff88]">
                MODULE 01
              </div>

              <h2 className="mt-1 text-2xl font-bold text-white">
                POOLS DE LIQUIDEZ
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Monitoramento de pools, TVL, volume, fees e APR.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <DashboardCard title="TVL TOTAL" value="--" />
              <DashboardCard title="VOLUME 24H" value="--" />
              <DashboardCard title="FEES 24H" value="--" />
            </div>

            <div className="mt-5 border border-[#1c2733] bg-[#111820] p-5">
              <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="font-mono text-xs text-[#00ff88]">
                    DEX RADAR
                  </div>

                  <h3 className="mt-1 font-bold text-white">
                    LIQUIDITY POOLS
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {["Uniswap", "Raydium", "Meteora", "Orca", "Project X"].map(
                    (dex) => (
                      <span
                        key={dex}
                        className="border border-[#1c2733] px-3 py-1 font-mono text-xs text-[#7a90a2]"
                      >
                        {dex}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="border-b border-[#1c2733] font-mono text-xs text-[#7a90a2]">
                    <tr>
                      <th className="px-3 py-3">POOL</th>
                      <th className="px-3 py-3">DEX</th>
                      <th className="px-3 py-3">TVL</th>
                      <th className="px-3 py-3">VOLUME 24H</th>
                      <th className="px-3 py-3">APR</th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-10 text-center font-mono text-xs text-[#7a90a2]"
                      >
                        AGUARDANDO CONEXÃO COM OS DADOS DE LIQUIDEZ...
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* HASH REPORT */}
        {activeTab === "report" && (
          <section>
            <ModuleHeader
              module="MODULE 02"
              title="HASH REPORT"
              description="Visão consolidada do mercado DeFi, liquidez, fees, volume e risco."
            />

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <DashboardCard title="MARKET TVL" value="--" />
              <DashboardCard title="TOP FEES" value="--" />
              <DashboardCard title="TOP VOLUME" value="--" />
              <DashboardCard title="RISK LEVEL" value="--" />
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <InfoPanel title="MARKET OVERVIEW">
                Dados de mercado serão alimentados pelas APIs do DeFi.Punks.
              </InfoPanel>

              <InfoPanel title="CHAIN INTELLIGENCE">
                Artemis será conectado aqui para análise de fees por chain.
              </InfoPanel>

              <InfoPanel title="DERIVATIVES">
                CoinGlass será utilizado para dados de futuros, opções e
                indicadores.
              </InfoPanel>

              <InfoPanel title="RWA / xSTOCKS">
                Dados de ativos tokenizados serão integrados neste módulo.
              </InfoPanel>
            </div>
          </section>
        )}

        {/* DEX INTELLIGENCE */}
        {activeTab === "dex" && (
          <section>
            <ModuleHeader
              module="MODULE 03"
              title="DEX INTELLIGENCE"
              description="Análise comparativa dos principais DEXs monitorados pelo DeFi.Punks."
            />

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {["UNISWAP", "RAYDIUM", "METEORA", "ORCA", "PROJECT X"].map(
                (dex) => (
                  <div
                    key={dex}
                    className="border border-[#1c2733] bg-[#111820] p-5"
                  >
                    <div className="font-mono text-xs text-[#00aaff]">
                      DEX
                    </div>

                    <div className="mt-2 font-bold text-white">{dex}</div>

                    <div className="mt-5 space-y-2 font-mono text-xs text-[#7a90a2]">
                      <div className="flex justify-between">
                        <span>TVL</span>
                        <span>--</span>
                      </div>

                      <div className="flex justify-between">
                        <span>VOLUME</span>
                        <span>--</span>
                      </div>

                      <div className="flex justify-between">
                        <span>FEES</span>
                        <span>--</span>
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {/* CARTEIRA */}
        {activeTab === "wallet" && (
          <section>
            <ModuleHeader
              module="MODULE 04"
              title="CARTEIRA"
              description="Wallet Intelligence — ativos, LPs, staking e NFTs."
            />

            <div className="border border-[#1c2733] bg-[#111820] p-5">
              <label className="mb-2 block font-mono text-xs text-[#7a90a2]">
                WALLET ADDRESS
              </label>

              <div className="flex flex-col gap-3 md:flex-row">
                <input
                  type="text"
                  placeholder="0x... ou endereço Solana / Bitcoin"
                  className="flex-1 border border-[#1c2733] bg-[#070a0d] px-4 py-3 font-mono text-sm text-white outline-none focus:border-[#00ff88]"
                />

                <button className="border border-[#00ff88] bg-[#00ff88]/10 px-6 py-3 font-mono text-xs text-[#00ff88] hover:bg-[#00ff88]/20">
                  ANALISAR
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-4">
              <DashboardCard title="ASSETS" value="--" />
              <DashboardCard title="LIQUIDITY" value="--" />
              <DashboardCard title="STAKING" value="--" />
              <DashboardCard title="NFTs" value="--" />
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <InfoPanel title="ASSETS">
                Etherscan, Solscan e mempool.space serão utilizados para
                identificar os ativos da carteira.
              </InfoPanel>

              <InfoPanel title="DEFI POSITIONS">
                As posições de LP e staking serão classificadas por protocolo.
              </InfoPanel>
            </div>
          </section>
        )}

        {/* COTAÇÕES */}
        {activeTab === "crypto" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <ModuleHeader
                module="MODULE 05"
                title="COTAÇÕES"
                description="Market data em tempo real via CoinGecko."
              />

              <button
                onClick={loadCrypto}
                disabled={loadingCrypto}
                className="border border-[#00ff88] bg-[#00ff88]/10 px-5 py-2 font-mono text-xs text-[#00ff88] hover:bg-[#00ff88]/20 disabled:opacity-50"
              >
                {loadingCrypto ? "ATUALIZANDO..." : "ATUALIZAR"}
              </button>
            </div>

            {cryptoError && (
              <div className="mb-5 border border-[#ff3355] bg-[#ff3355]/10 p-4 font-mono text-xs text-[#ff3355]">
                {cryptoError}
              </div>
            )}

            {loadingCrypto && !crypto && (
              <div className="border border-[#1c2733] bg-[#111820] p-10 text-center font-mono text-sm text-[#7a90a2]">
                CONSULTANDO COINGECKO...
              </div>
            )}

            {crypto && (
              <>
                <div className="mb-5 grid gap-4 md:grid-cols-3">
                  {crypto.assets.map((asset) => (
                    <div
                      key={asset.id}
                      className="border border-[#1c2733] bg-[#111820] p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-mono text-xs text-[#7a90a2]">
                            {asset.symbol}
                          </div>

                          <h3 className="mt-1 text-xl font-bold text-white">
                            {asset.name}
                          </h3>
                        </div>

                        <div className="rounded border border-[#00ff88]/30 px-2 py-1 font-mono text-[10px] text-[#00ff88]">
                          LIVE
                        </div>
                      </div>

                      <div className="mt-6 text-2xl font-bold text-[#00ff88]">
                        {formatUsd(asset.priceUsd)}
                      </div>

                      <div
                        className={`mt-2 font-mono text-sm ${
                          asset.change24h !== null && asset.change24h >= 0
                            ? "text-[#00ff88]"
                            : "text-[#ff3355]"
                        }`}
                      >
                        {formatPercent(asset.change24h)} / 24H
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border border-[#1c2733] bg-[#111820] p-5">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="font-mono text-xs text-[#00ff88]">
                        DATA SOURCE
                      </div>

                      <div className="mt-1 font-bold text-white">
                        COINGECKO
                      </div>
                    </div>

                    <div className="font-mono text-xs text-[#7a90a2]">
                      Última atualização:{" "}
                      {new Date(crypto.updatedAt).toLocaleString("pt-BR")}
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-10 border-t border-[#1c2733] py-5 text-center">
          <div className="font-mono text-[10px] tracking-[0.3em] text-[#7a90a2]">
            DEFI.PUNKS™ — ON-CHAIN INTELLIGENCE TERMINAL
          </div>
        </footer>
      </div>
    </main>
  );
}

function ModuleHeader({
  module,
  title,
  description,
}: {
  module: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5">
      <div className="font-mono text-xs text-[#00ff88]">{module}</div>

      <h2 className="mt-1 text-2xl font-bold text-white">{title}</h2>

      <p className="mt-2 text-sm text-[#7a90a2]">{description}</p>
    </div>
  );
}

function DashboardCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="border border-[#1c2733] bg-[#111820] p-5">
      <div className="font-mono text-xs text-[#7a90a2]">{title}</div>

      <div className="mt-3 text-2xl font-bold text-white">{value}</div>
    </div>
  );
}

function InfoPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-[#1c2733] bg-[#111820] p-5">
      <div className="font-mono text-xs text-[#00aaff]">{title}</div>

      <div className="mt-4 text-sm leading-6 text-[#7a90a2]">{children}</div>
    </div>
  );
}
