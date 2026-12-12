"use client";

type HashReportProps = {
  pools?: any[];
  coins?: any[];
  generatedAt?: string;
};

function fmtUsd(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 1000 ? 0 : 2,
  }).format(value);
}

function fmtPct(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";

  const sign = value >= 0 ? "+" : "";

  return sign + value.toFixed(2) + "%";
}

export default function HashReport({
  pools = [],
  coins = [],
  generatedAt,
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

  const today =
    generatedAt ||
    new Date().toLocaleDateString("pt-BR");

  return (
    <section className="hash-report">
      <div>
        <div>DeFi.Punks™ // DESK INSTITUCIONAL</div>

        <h1>
          HASH <span>REPORT</span> 3.0
        </h1>

        <div>
          NEO™ ANALYST SYSTEM // EDIÇÃO DIÁRIA // {today}
        </div>

        <div>
          ● NEO™ ONLINE
          <br />
          RISK ENGINE // ACTIVE
        </div>
      </div>

      <hr />

      <div>
        <strong>MARKET INTELLIGENCE</strong>

        <p>
          Estrutura de mercado monitorada através dos dados
          disponíveis no Pool Radar.
        </p>
      </div>

      <hr />

      <div>
        <h2>MARKET SNAPSHOT</h2>

        <div>
          <h3>BTC / USD</h3>

          <strong>
            {fmtUsd(
              btc?.priceUsd ??
                btc?.current_price
            )}
          </strong>

          <div>
            {fmtPct(
              btc?.change24h ??
                btc?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div>
          <h3>ETH / USD</h3>

          <strong>
            {fmtUsd(
              eth?.priceUsd ??
                eth?.current_price
            )}
          </strong>

          <div>
            {fmtPct(
              eth?.change24h ??
                eth?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div>
          <h3>SOL / USD</h3>

          <strong>
            {fmtUsd(
              sol?.priceUsd ??
                sol?.current_price
            )}
          </strong>

          <div>
            {fmtPct(
              sol?.change24h ??
                sol?.price_change_percentage_24h
            )}
          </div>
        </div>

        <div>
          <h3>POOLS MONITORADAS</h3>

          <strong>{pools.length}</strong>
        </div>
      </div>

      <hr />

      <section>
        <h2>01 — EXECUTIVE SUMMARY</h2>

        <p>
          O HASH REPORT 3.0 consolida os principais sinais
          de mercado do ecossistema DeFi.Punks™, com foco em
          liquidez, preços, volume e estrutura de mercado.
        </p>

        <p>
          NEO™ STATUS: monitoramento operacional ativo.
        </p>

        <p>
          RISK MODE: análise gradual.
        </p>
      </section>

      <hr />

      <section>
        <h2>02 — MARKET STRUCTURE</h2>

        <div>
          <h3>FEAR & GREED</h3>
          <strong>—</strong>
          <p>Aguardando fonte.</p>
        </div>

        <div>
          <h3>BTC DOMINANCE</h3>
          <strong>—</strong>
          <p>Aguardando fonte.</p>
        </div>

        <div>
          <h3>STABLECOINS</h3>
          <strong>—</strong>
          <p>Aguardando fonte.</p>
        </div>

        <div>
          <h3>ALTCOIN INDEX</h3>
          <strong>—</strong>
          <p>Aguardando fonte.</p>
        </div>
      </section>

      <hr />

      <section>
        <h2>03 — LIQUIDITY INTELLIGENCE</h2>

        {pools.length === 0 ? (
          <p>Nenhuma pool disponível no momento.</p>
        ) : (
          <table>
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
              {pools.slice(0, 8).map((pool, index) => (
                <tr key={pool.id ?? index}>
                  <td>
                    {pool.pair ??
                      pool.symbol ??
                      "TOKEN / TOKEN"}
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

                  <td>ACTIVE</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <hr />

      <section>
        <h2>04 — TOP LIQUIDITY SIGNAL</h2>

        {topPool ? (
          <div>
            <h3>POOL DE MAIOR PRIORIDADE</h3>

            <strong>
              {topPool.pair ??
                topPool.symbol ??
                "TOKEN / TOKEN"}
            </strong>

            <p>
              TVL:{" "}
              {fmtUsd(
                topPool.tvl ??
                  topPool.totalValueLockedUSD ??
                  topPool.tvlUsd
              )}
            </p>
          </div>
        ) : (
          <p>Aguardando dados das pools.</p>
        )}
      </section>

      <hr />

      <section>
        <h2>05 — LP RANGE SCENARIOS</h2>

        <div>
          <h3>CONSERVADOR</h3>

          <strong>WIDE</strong>

          <p>
            Maior durabilidade de range e menor necessidade
            de gestão.
          </p>
        </div>

        <div>
          <h3>BALANCED</h3>

          <strong>MEDIUM</strong>

          <p>
            Equilíbrio entre eficiência de capital e
            durabilidade.
          </p>
        </div>

        <div>
          <h3>CONCENTRATED</h3>

          <strong>HIGH RISK</strong>

          <p>
            Maior eficiência potencial, porém exige gestão
            frequente.
          </p>
        </div>

        <div>
          <h3>NEO MODE</h3>

          <strong>GRADUAL</strong>

          <p>
            Evitar concentração excessiva em movimentos de
            alta volatilidade.
          </p>
        </div>
      </section>

      <hr />

      <footer>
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
