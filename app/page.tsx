"use client";

import { useState } from "react";

const tabs = [
  { id: "pools", label: "POOLS" },
  { id: "report", label: "HASH REPORT" },
  { id: "dex", label: "DEX INTELLIGENCE" },
  { id: "wallet", label: "CARTEIRA" },
  { id: "crypto", label: "COTAÇÕES" },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState("pools");

  return (
    <main className="min-h-screen bg-[#070a0d] text-[#c8d8e8]">
      <div className="mx-auto max-w-[1080px] px-4">

        {/* HEADER */}
        <header className="border-b border-[#1c2733] py-6">
          <div className="flex flex-wrap items-end justify-between gap-5">

            <div>
              <div className="text-[10px] font-bold tracking-[4px] text-[#00ff88]">
                ⬡ DEFI.PUNKS™
              </div>

              <h1 className="mt-1 text-3xl font-black tracking-[3px] text-white">
                POOL <span className="text-[#00ff88]">RADAR</span>
              </h1>

              <p className="mt-1 text-xs tracking-[2px] text-[#7a90a2]">
                Pools de liquidez, Hash Report e carteira dos clientes
              </p>
            </div>

            {/* TABS */}
            <nav className="flex flex-wrap gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`border px-4 py-2 text-xs font-bold tracking-wider transition ${
                    activeTab === tab.id
                      ? "border-[#00ff88] bg-[#00ff88]/10 text-[#00ff88]"
                      : "border-[#1c2733] bg-[#111820] text-[#7a90a2] hover:border-[#00ff88] hover:text-[#00ff88]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

          </div>
        </header>

        {/* STATUS */}
        <div className="flex items-center gap-2 border-b border-[#1c2733] py-3 text-xs">
          <span className="h-2 w-2 rounded-full bg-[#00ff88]" />
          <span className="font-mono text-[#7a90a2]">
            DEFI.PUNKS // SISTEMA ONLINE
          </span>

          <button className="ml-auto border border-[#1c2733] bg-[#111820] px-3 py-1 text-xs hover:border-[#00ff88]">
            ATUALIZAR
          </button>
        </div>

        {/* CONTENT */}
        <section className="py-8">

          {activeTab === "pools" && (
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">
                POOLS DE LIQUIDEZ
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Monitoramento de liquidez, volume, fees e rendimento.
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-3">

                <div className="border border-[#1c2733] bg-[#111820] p-5">
                  <div className="text-xs text-[#7a90a2]">TVL</div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    —
                  </div>
                </div>

                <div className="border border-[#1c2733] bg-[#111820] p-5">
                  <div className="text-xs text-[#7a90a2]">
                    VOLUME 24H
                  </div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    —
                  </div>
                </div>

                <div className="border border-[#1c2733] bg-[#111820] p-5">
                  <div className="text-xs text-[#7a90a2]">
                    FEES 24H
                  </div>
                  <div className="mt-2 text-2xl font-bold text-white">
                    —
                  </div>
                </div>

              </div>

              <div className="mt-6 border border-[#1c2733] bg-[#111820] p-6">
                <div className="font-mono text-xs text-[#00ff88]">
                  AGUARDANDO DADOS DAS APIs
                </div>

                <p className="mt-3 text-sm text-[#7a90a2]">
                  Nesta etapa estamos preparando a estrutura. No próximo
                  passo conectaremos os dados reais, começando pela
                  CoinGecko.
                </p>
              </div>
            </div>
          )}

          {activeTab === "report" && (
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">
                HASH REPORT
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Relatório consolidado de mercado, liquidez, fees e risco.
              </p>
            </div>
          )}

          {activeTab === "dex" && (
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">
                DEX INTELLIGENCE
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Uniswap · Raydium · Meteora · Orca · Project X
              </p>
            </div>
          )}

          {activeTab === "wallet" && (
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">
                CARTEIRA
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Rastreamento de assets, LPs, staking e NFTs.
              </p>

              <div className="mt-6 border border-[#1c2733] bg-[#111820] p-6">
                <label className="text-xs text-[#7a90a2]">
                  ENDEREÇO DA CARTEIRA
                </label>

                <div className="mt-3 flex gap-2">
                  <input
                    className="w-full border border-[#1c2733] bg-[#070a0d] px-4 py-3 text-sm outline-none focus:border-[#00ff88]"
                    placeholder="0x... ou endereço Solana / Bitcoin"
                  />

                  <button className="border border-[#00ff88] bg-[#00ff88]/10 px-5 text-xs font-bold text-[#00ff88]">
                    RASTREAR
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "crypto" && (
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">
                COTAÇÕES
              </h2>

              <p className="mt-2 text-sm text-[#7a90a2]">
                Dados de mercado fornecidos pela CoinGecko.
              </p>

              <div className="mt-6 border border-[#1c2733] bg-[#111820] p-6">
                <div className="font-mono text-xs text-[#00ff88]">
                  COINGECKO
                </div>

                <p className="mt-3 text-sm text-[#7a90a2]">
                  Conexão com dados reais será ativada no próximo passo.
                </p>
              </div>
            </div>
          )}

        </section>

        {/* FOOTER */}
        <footer className="border-t border-[#1c2733] py-6 text-center text-xs text-[#536778]">
          DEFI.PUNKS™ — POOL RADAR
        </footer>

      </div>
    </main>
  );
}
