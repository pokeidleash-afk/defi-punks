```tsx
"use client";

type HashReportProps = {
  pools?: any[];
  coins?: any[];
};

const fmtUsd = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
};

const fmtPct = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) return "—";

  const sign = value >= 0 ? "+" : "";

  return sign + value.toFixed(2) + "%";
};

export default function HashReport({
  pools = [],
  coins = [],
}: HashReportProps) {
  const btc =
    coins.find(
      (coin) =>
        String(coin.symbol ?? "").toLowerCase() === "btc" ||
        String(coin.id ?? "").toLowerCase() === "bitcoin"
    ) ?? null;

  const eth =
    coins.find(
      (coin) =>
        String(coin.symbol ?? "").toLowerCase() === "eth" ||
        String(coin.id ?? "").toLowerCase() === "ethereum"
    ) ?? null;

  const sol =
    coins.find(
      (coin) =>
        String(coin.symbol ?? "").toLowerCase() === "sol" ||
        String(coin.id ?? "").toLowerCase() === "solana"
    ) ?? null;

  const topPool = pools.length > 0 ? pools[0] : null;

  const today = new Date().toLocaleDateString("pt-BR");

  return (
    <section className="hash-report">
      <style>{`
        .hash-report {
          --g: #00ffa3;
          --c: #00d4ff;
          --y: #ffc857;
          --r: #ff4444;
          --p: #b06aff;
          --void: #040810;
          --panel: #07111d;
          --line: rgba(0, 212, 255, .18);

          color: #dcecff;
          background:
            radial-gradient(
              circle at 20% 0%,
              rgba(0,255,163,.08),
              transparent 28%
            ),
            radial-gradient(
              circle at 90% 10%,
              rgba(0,212,255,.08),
              transparent 30%
            ),
            var(--void);

          border: 1px solid var(--line);
          padding: 22px;
          font-family: "Courier New", monospace;
          box-shadow: 0 0 40px rgba(0,0,0,.35);
        }

        .hr-top {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          border-bottom: 1px solid var(--line);
          padding-bottom: 18px;
          margin-bottom: 18px;
        }

        .hr-brand {
          color: var(--g);
          font-size: 12px;
          letter-spacing: 2px;
        }

        .hr-title {
          font-family: Arial, sans-serif;
          font-size: clamp(30px, 5vw, 58px);
          font-weight: 900;
          letter-spacing: 3px;
          color: white;
          margin: 5px 0;
        }

        .hr-title span {
          color: var(--g);
        }

        .hr-sub {
          color: #7892aa;
          font-size: 11px;
          letter-spacing: 1px;
        }

        .hr-status {
          text-align: right;
          color: var(--g);
          font-size: 11px;
          white-space: nowrap;
        }

        .hr-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin: 15px 0;
        }

        .hr-card {
          background: linear-gradient(
            145deg,
            rgba(7,17,29,.96),
            rgba(3,9,16,.96)
          );

          border: 1px solid var(--line);
          padding: 14px;
          min-height: 92px;
        }

        .hr-label {
          color: #6d879e;
          font-size: 10px;
          letter-spacing: 1.5px;
          margin-bottom: 9px;
        }

        .hr-value {
          color: white;
          font-family: Arial, sans-serif;
          font-size: 22px;
          font-weight: 800;
        }

        .green {
          color: var(--g);
        }

        .cyan {
          color: var(--c);
        }

        .yellow {
          color: var(--y);
        }

        .red {
          color: var(--r);
        }

        .hr-section {
          margin-top: 18px;
        }

        .hr-section-title {
          color: var(--c);
          border-bottom: 1px solid var(--line);
          padding-bottom: 8px;
          margin-bottom: 10px;
          font-size: 12px;
          letter-spacing: 2px;
        }

        .hr-alert {
          border: 1px solid rgba(0,255,163,.35);
          background: rgba(0,255,163,.045);
          padding: 15px;
          margin-bottom: 15px;
        }

        .hr-alert strong {
          color: var(--g);
        }

        .hr-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
        }

        .hr-table th {
          color: #638198;
          text-align: left;
          padding: 9px;
          border-bottom: 1px solid var(--line);
        }

        .hr-table td {
          padding: 10px 9px;
          border-bottom: 1px solid rgba(255,255,255,.05);
        }

        .hr-table tr:hover {
          background: rgba(0,212,255,.035);
        }

        .hr-badge {
          display: inline-block;
          border: 1px solid rgba(0,255,163,.35);
          color: var(--g);
          padding: 4px 7px;
          font-size: 9px;
          letter-spacing: 1px;
        }

        .hr-footer {
          margin-top: 22px;
          padding-top: 15px;
          border-top: 1px solid var(--line);
          color: #536b80;
          font-size: 9px;
          line-height: 1.7;
          letter-spacing: .6px;
        }

        @media (max-width: 900px) {
          .hr-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .hr-top {
            flex-direction: column;
          }

          .hr-status {
            text-align: left;
          }

          .hr-table {
            display: block;
            overflow-x: auto;
          }
        }

        @media (max-width: 550px) {
          .hr-grid {
            grid-template-columns: 1fr;
          }

          .hash-report {
            padding: 12px;
          }
        }
      `}</style>

      <header className="hr-top">
        <div>
          <div className="hr-brand">
            DeFi.Punks™ // DESK INSTITUCIONAL
          </div>

          <div className="hr-title">
            HASH <span>REPORT</span> 3.0
          </div>

          <div className="hr-sub">
            NEO™ ANALYST SYSTEM // EDIÇÃO DIÁRIA // {today}
          </div>
        </div>

        <div className="hr-status">
          ● NEO™ ONLINE
          <br />
          RISK ENGINE // ACTIVE
        </div>
      </header>

      <div className="hr-alert">
        <strong>MARKET INTELLIGENCE</strong>
        <br />
        Estrutura de mercado monitorada em tempo real através dos dados
        disponíveis no Pool Radar. O relatório combina mercado, liquidez,
        volatilidade e estrutura de pools.
      </div>

      <div className="hr-grid">
        <div className="hr-card">
          <div className="hr-label">BTC / USD</div>

          <div className="hr-value">
            {fmtUsd(btc?.priceUsd ?? btc?.current_price)}
          </div>

          <div className="green">
            {fmtPct(
              btc?.change24h ??
                btc?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div className="hr-card">
          <div className="hr-label">ETH / USD</div>

          <div className="hr-value">
            {fmtUsd(eth?.priceUsd ?? eth?.current_price)}
          </div>

          <div className="green">
            {fmtPct(
              eth?.change24h ??
                eth?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div className="hr-card">
          <div className="hr-label">SOL / USD</div>

          <div className="hr-value">
            {fmtUsd(sol?.priceUsd ?? sol?.current_price)}
          </div>

          <div className="cyan">
            {fmtPct(
              sol?.change24h ??
                sol?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div className="hr-card">
          <div className="hr-label">POOLS MONITORADAS</div>

          <div className="hr-value">
            {pools.length}
          </div>

          <div className="yellow">
            POOL RADAR
          </div>
        </div>
      </div>

      <div className="hr-section">
        <div className="hr-section-title">
          01 — EXECUTIVE SUMMARY
        </div>

        <div className="hr-card">
          <p>
            O HASH REPORT 3.0 consolida os principais sinais
            de mercado do ecossistema DeFi.Punks™, com foco em
            liquidez, preços, volume, estrutura de mercado e
            oportunidades de pools.
          </p>

          <p>
            <span className="green">
              NEO™ STATUS:
            </span>{" "}
            monitoramento operacional ativo.
          </p>

          <p>
            <span className="yellow">
              RISK MODE:
            </span>{" "}
            análise gradual — evitar decisões baseadas em um
            único indicador.
          </p>
        </div>
      </div>

      <div className="hr-section">
        <div className="hr-section-title">
          02 — MARKET STRUCTURE
        </div>

        <div className="hr-grid">
          <div className="hr-card">
            <div className="hr-label">
              FEAR & GREED
            </div>

            <div className="hr-value yellow">
              —
            </div>

            <div>
              aguardando fonte
            </div>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              BTC DOMINANCE
            </div>

            <div className="hr-value cyan">
              —
            </div>

            <div>
              aguardando fonte
            </div>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              STABLECOINS
            </div>

            <div className="hr-value">
              —
            </div>

            <div>
              aguardando fonte
            </div>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              ALTCOIN INDEX
            </div>

            <div className="hr-value">
              —
            </div>

            <div>
              aguardando fonte
            </div>
          </div>
        </div>
      </div>

      <div className="hr-section">
        <div className="hr-section-title">
          03 — LIQUIDITY INTELLIGENCE
        </div>

        <div className="hr-card">
          <div style={{ overflowX: "auto" }}>
            <table className="hr-table">
              <thead>
                <tr>
                  <th>POOL</th>
                  <th>DEX</th>
                  <th>TVL</th>
                  <th>VOLUME</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {pools.slice(0, 8).map(
                  (pool, index) => (
                    <tr
                      key={
                        pool.id ?? index
                      }
                    >
                      <td>
                        {pool.pair ??
                          pool.symbol ??
                          `${pool.token0?.symbol ?? "TOKEN"} / ${
                            pool.token1?.symbol ?? "TOKEN"
                          }`}
                      </td>

                      <td>
                        {pool.dex ??
                          pool.protocol ??
                          "Uniswap"}
                      </td>

                      <td>
                        {fmtUsd(
                          pool.tvl ??
                            pool.totalValueLockedUSD ??
                            pool.tvlUsd
                        )}
                      </td>

                      <td>
                        {fmtUsd(
                          pool.volume24h ??
                            pool.volumeUSD ??
                            pool.volume24hUsd
                        )}
                      </td>

                      <td>
                        <span className="hr-badge">
                          ACTIVE
                        </span>
                      </td>
                    </tr>
                  )
                )}

                {pools.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      Nenhuma pool disponível
                      no momento.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="hr-section">
        <div className="hr-section-title">
          04 — TOP LIQUIDITY SIGNAL
        </div>

        <div className="hr-card">
          {topPool ? (
            <>
              <div className="hr-label">
                POOL DE MAIOR PRIORIDADE
              </div>

              <div className="hr-value green">
                {topPool.pair ??
                  topPool.symbol ??
                  `${topPool.token0?.symbol ?? "TOKEN"} / ${
                    topPool.token1?.symbol ?? "TOKEN"
                  }`}
              </div>

              <p>
                TVL:{" "}
                <strong>
                  {fmtUsd(
                    topPool.tvl ??
                      topPool.totalValueLockedUSD ??
                      topPool.tvlUsd
                  )}
                </strong>
              </p>
            </>
          ) : (
            <div className="yellow">
              Aguardando dados das pools.
            </div>
          )}
        </div>
      </div>

      <div className="hr-section">
        <div className="hr-section-title">
          05 — LP RANGE SCENARIOS
        </div>

        <div className="hr-grid">
          <div className="hr-card">
            <div className="hr-label">
              CONSERVADOR
            </div>

            <div className="hr-value green">
              WIDE
            </div>

            <p>
              Maior durabilidade de range e menor
              necessidade de gestão.
            </p>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              BALANCED
            </div>

            <div className="hr-value cyan">
              MEDIUM
            </div>

            <p>
              Equilíbrio entre eficiência de capital
              e durabilidade.
            </p>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              CONCENTRATED
            </div>

            <div className="hr-value red">
              HIGH RISK
            </div>

            <p>
              Maior eficiência potencial, porém exige
              gestão frequente.
            </p>
          </div>

          <div className="hr-card">
            <div className="hr-label">
              NEO MODE
            </div>

            <div className="hr-value yellow">
              GRADUAL
            </div>

            <p>
              Evitar concentração excessiva em
              movimentos de alta volatilidade.
            </p>
          </div>
        </div>
      </div>

      <footer className="hr-footer">
        DeFi.Punks™ HASH REPORT 3.0 — NEO™ ANALYST
        <br />
        FONTES: COINGECKO · UNISWAP · THE GRAPH · POOL RADAR
        <br />
        ESTE RELATÓRIO É EXCLUSIVAMENTE EDUCACIONAL E NÃO
        CONSTITUI RECOMENDAÇÃO DE INVESTIMENTO.
        <br />
        MERCADOS DE CRIPTOATIVOS ENVOLVEM RISCO SUBSTANCIAL
        DE PERDA.
      </footer>
    </section>
  );
}
```
