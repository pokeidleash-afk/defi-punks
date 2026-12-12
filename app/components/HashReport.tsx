"use client";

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
  totalValueLockedUsd?: number | string;
  totalValueLocked?: number | string;

  tvl?: number | string;
  tvlUSD?: number | string;
  tvlUsd?: number | string;

  liquidityUSD?: number | string;
  liquidityUsd?: number | string;

  volumeUSD?: number | string;
  volumeUsd?: number | string;

  volume24h?: number | string;
  volume24hUSD?: number | string;
  volume24hUsd?: number | string;

  [key: string]: unknown;
};

type HashReportProps = {
  pools?: Pool[];
  coins?: Coin[];
};

function numberValue(
  value: number | string | null | undefined
) {
  if (value == null || value === "") {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const cleaned = String(value)
    .replace(/\$/g, "")
    .replace(/,/g, "")
    .replace(/%/g, "")
    .trim();

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : null;
}

function firstNumber(
  values: unknown[]
) {
  for (const value of values) {
    if (
      typeof value === "number" ||
      typeof value === "string"
    ) {
      const parsed = numberValue(value);

      if (parsed != null) {
        return parsed;
      }
    }
  }

  return null;
}

function money(
  value: number | null | undefined,
  decimals = 2
) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: decimals,
  }).format(value);
}

function compactMoney(
  value: number | null | undefined
) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function percent(
  value: number | null | undefined
) {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }

  const sign = value >= 0 ? "+" : "";

  return sign + value.toFixed(2) + "%";
}

function coinBySymbol(
  coins: Coin[],
  symbol: string
) {
  const target = symbol.toLowerCase();

  return (
    coins.find(
      (coin) =>
        coin.symbol.toLowerCase() === target
    ) ?? null
  );
}

function poolName(pool: Pool) {
  if (pool.pair) {
    return pool.pair;
  }

  if (pool.name) {
    return pool.name;
  }

  if (pool.symbol) {
    return pool.symbol;
  }

  const token0 =
    pool.token0?.symbol ??
    pool.token0?.name;

  const token1 =
    pool.token1?.symbol ??
    pool.token1?.name;

  if (token0 && token1) {
    return token0 + "/" + token1;
  }

  return "POOL";
}

function poolTvl(pool: Pool) {
  return firstNumber([
    pool.tvl,
    pool.tvlUSD,
    pool.tvlUsd,
    pool.totalValueLockedUSD,
    pool.totalValueLockedUsd,
    pool.totalValueLocked,
    pool.liquidityUSD,
    pool.liquidityUsd,

    (pool as any)?.stats?.tvl,
    (pool as any)?.stats?.tvlUSD,
    (pool as any)?.stats?.tvlUsd,

    (pool as any)?.liquidity?.usd,
    (pool as any)?.liquidity?.USD,

    (pool as any)?.metrics?.tvl,
    (pool as any)?.metrics?.tvlUSD,
    (pool as any)?.metrics?.tvlUsd,
  ]);
}

function poolVolume(pool: Pool) {
  return firstNumber([
    pool.volume24h,
    pool.volume24hUSD,
    pool.volume24hUsd,
    pool.volumeUSD,
    pool.volumeUsd,

    (pool as any)?.stats?.volume24h,
    (pool as any)?.stats?.volume24hUSD,
    (pool as any)?.stats?.volume24hUsd,

    (pool as any)?.volume?.usd,
    (pool as any)?.volume?.USD,

    (pool as any)?.metrics?.volume24h,
    (pool as any)?.metrics?.volume24hUSD,
    (pool as any)?.metrics?.volume24hUsd,
  ]);
}

function poolRatio(pool: Pool) {
  const tvl = poolTvl(pool);
  const volume = poolVolume(pool);

  if (
    tvl == null ||
    tvl === 0 ||
    volume == null
  ) {
    return null;
  }

  return volume / tvl;
}

function formatDate() {
  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  ).format(new Date());
}

export default function HashReport({
  pools = [],
  coins = [],
}: HashReportProps) {
  const btc = coinBySymbol(coins, "btc");
  const eth = coinBySymbol(coins, "eth");
  const sol = coinBySymbol(coins, "sol");

  const validPools = pools.filter(
    (pool) => poolTvl(pool) != null
  );

  const totalTvl = validPools.reduce(
    (sum, pool) =>
      sum + (poolTvl(pool) ?? 0),
    0
  );

  const totalVolume = validPools.reduce(
    (sum, pool) =>
      sum + (poolVolume(pool) ?? 0),
    0
  );

  const topPools = [...validPools]
    .sort(
      (a, b) =>
        (poolTvl(b) ?? 0) -
        (poolTvl(a) ?? 0)
    )
    .slice(0, 8);

  const topVolumePool =
    [...validPools].sort(
      (a, b) =>
        (poolVolume(b) ?? 0) -
        (poolVolume(a) ?? 0)
    )[0] ?? null;

  const btcChange =
    btc?.change24h ?? null;

  const ethChange =
    eth?.change24h ?? null;

  const solChange =
    sol?.change24h ?? null;

  const marketAverage = [
    btcChange,
    ethChange,
    solChange,
  ].filter(
    (value): value is number =>
      value != null
  );

  const averageChange =
    marketAverage.length > 0
      ? marketAverage.reduce(
          (sum, value) => sum + value,
          0
        ) / marketAverage.length
      : null;

  let riskMode = "GRADUAL";

  if (
    averageChange != null &&
    averageChange > 3
  ) {
    riskMode = "CAUTIOUS";
  }

  if (
    averageChange != null &&
    averageChange < -5
  ) {
    riskMode = "DEFENSIVE";
  }

  return (
    <div className="hash-report">

      <header className="hash-header">
        <div>
          <div className="hash-kicker">
            DeFi.Punks™ // DESK INSTITUCIONAL
          </div>

          <h1 className="hash-title">
            HASH REPORT <span>3.0</span>
          </h1>

          <div className="hash-subtitle">
            NEO™ ANALYST SYSTEM // EDIÇÃO DIÁRIA //{" "}
            {formatDate()}
          </div>
        </div>

        <div className="hash-status">
          <div className="status-online">
            ● NEO™ ONLINE
          </div>

          <div className="status-risk">
            RISK ENGINE // ACTIVE
          </div>
        </div>
      </header>

      <section className="hash-intelligence">
        <div className="section-label">
          MARKET INTELLIGENCE
        </div>

        <p>
          Estrutura de mercado monitorada
          através dos dados disponíveis no
          Pool Radar.
        </p>

        <div className="source-line">
          LIVE DATA // COINGECKO · UNISWAP ·
          THE GRAPH · POOL RADAR
        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>MARKET SNAPSHOT</span>
          <small>01 / LIVE MARKET</small>
        </div>

        <div className="market-grid">

          <div className="market-card">
            <div className="card-label">
              BTC / USD
            </div>

            <div className="card-price">
              {money(btc?.priceUsd)}
            </div>

            <div
              className={
                btcChange != null &&
                btcChange >= 0
                  ? "positive"
                  : "negative"
              }
            >
              {percent(btcChange)}
            </div>

            <div className="card-meta">
              MARKET DATA // COINGECKO
            </div>
          </div>

          <div className="market-card">
            <div className="card-label">
              ETH / USD
            </div>

            <div className="card-price">
              {money(eth?.priceUsd)}
            </div>

            <div
              className={
                ethChange != null &&
                ethChange >= 0
                  ? "positive"
                  : "negative"
              }
            >
              {percent(ethChange)}
            </div>

            <div className="card-meta">
              MARKET DATA // COINGECKO
            </div>
          </div>

          <div className="market-card">
            <div className="card-label">
              SOL / USD
            </div>

            <div className="card-price">
              {money(sol?.priceUsd)}
            </div>

            <div
              className={
                solChange != null &&
                solChange >= 0
                  ? "positive"
                  : "negative"
              }
            >
              {percent(solChange)}
            </div>

            <div className="card-meta">
              MARKET DATA // COINGECKO
            </div>
          </div>

          <div className="market-card highlight">
            <div className="card-label">
              POOLS MONITORADAS
            </div>

            <div className="card-price">
              {pools.length}
            </div>

            <div className="positive">
              {validPools.length} COM TVL
            </div>

            <div className="card-meta">
              UNISWAP / THE GRAPH
            </div>
          </div>

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            01 — EXECUTIVE SUMMARY
          </span>

          <small>
            NEO™ CORE ENGINE
          </small>
        </div>

        <div className="executive-grid">

          <div className="executive-main">

            <p>
              O HASH REPORT 3.0 consolida os
              principais sinais de mercado do
              ecossistema DeFi.Punks™, com foco
              em liquidez, preços, volume e
              estrutura de mercado.
            </p>

            <p>
              O motor NEO™ utiliza os dados
              atualmente disponíveis no Pool Radar
              para construir uma leitura
              operacional do mercado.
            </p>

          </div>

          <div className="executive-status">

            <div>
              <span>NEO™ STATUS</span>

              <strong>
                MONITORAMENTO ATIVO
              </strong>
            </div>

            <div>
              <span>RISK MODE</span>

              <strong>
                {riskMode}
              </strong>
            </div>

            <div>
              <span>POOLS</span>

              <strong>
                {pools.length}
              </strong>
            </div>

          </div>

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            02 — MARKET STRUCTURE
          </span>

          <small>
            MACRO SIGNALS
          </small>
        </div>

        <div className="structure-grid">

          <div className="signal-card">
            <span>FEAR &amp; GREED</span>

            <strong>—</strong>

            <small>
              Fonte externa aguardando integração.
            </small>
          </div>

          <div className="signal-card">
            <span>BTC DOMINANCE</span>

            <strong>—</strong>

            <small>
              Fonte externa aguardando integração.
            </small>
          </div>

          <div className="signal-card">
            <span>STABLECOINS</span>

            <strong>—</strong>

            <small>
              Fonte externa aguardando integração.
            </small>
          </div>

          <div className="signal-card">
            <span>ALTCOIN INDEX</span>

            <strong>—</strong>

            <small>
              Fonte externa aguardando integração.
            </small>
          </div>

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            03 — LIQUIDITY INTELLIGENCE
          </span>

          <small>
            POOL RADAR
          </small>
        </div>

        <div className="liquidity-summary">

          <div>
            <span>TOTAL TVL</span>

            <strong>
              {compactMoney(totalTvl)}
            </strong>
          </div>

          <div>
            <span>VOLUME MONITORADO</span>

            <strong>
              {compactMoney(totalVolume)}
            </strong>
          </div>

          <div>
            <span>POOLS COM TVL</span>

            <strong>
              {validPools.length}
            </strong>
          </div>

        </div>

        {topPools.length > 0 ? (
          <div className="pool-table">

            <div className="pool-row pool-head">
              <span>POOL</span>
              <span>DEX</span>
              <span>NETWORK</span>
              <span>TVL</span>
              <span>VOL / TVL</span>
            </div>

            {topPools.map(
              (pool, index) => (
                <div
                  className="pool-row"
                  key={
                    pool.id ??
                    poolName(pool) +
                      "-" +
                      index
                  }
                >
                  <span>
                    <b>
                      {poolName(pool)}
                    </b>
                  </span>

                  <span>
                    {pool.dex ?? "—"}
                  </span>

                  <span>
                    {pool.network ?? "—"}
                  </span>

                  <span className="green">
                    {compactMoney(
                      poolTvl(pool)
                    )}
                  </span>

                  <span className="cyan">
                    {poolRatio(pool) == null
                      ? "—"
                      : poolRatio(pool)!.toFixed(2) +
                        "x"}
                  </span>
                </div>
              )
            )}

          </div>
        ) : (
          <div className="empty-state">
            Nenhuma pool disponível no
            momento.
          </div>
        )}

      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            04 — TOP LIQUIDITY SIGNAL
          </span>

          <small>
            NEO™ SIGNAL ENGINE
          </small>
        </div>

        {topVolumePool ? (
          <div className="top-signal">

            <div>
              <span>POOL</span>

              <strong>
                {poolName(topVolumePool)}
              </strong>
            </div>

            <div>
              <span>TVL</span>

              <strong>
                {compactMoney(
                  poolTvl(topVolumePool)
                )}
              </strong>
            </div>

            <div>
              <span>VOLUME</span>

              <strong>
                {compactMoney(
                  poolVolume(topVolumePool)
                )}
              </strong>
            </div>

            <div>
              <span>VOL / TVL</span>

              <strong>
                {poolRatio(topVolumePool) == null
                  ? "—"
                  : poolRatio(
                      topVolumePool
                    )!.toFixed(2) + "x"}
              </strong>
            </div>

          </div>
        ) : (
          <div className="empty-state">
            Aguardando dados das pools.
          </div>
        )}

      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            05 — TECHNICAL ANALYSIS
          </span>

          <small>
            MARKET 24H
          </small>
        </div>

        <div className="technical-grid">

          {[btc, eth, sol].map(
            (coin) => {
              if (!coin) return null;

              return (
                <div
                  className="technical-card"
                  key={coin.id}
                >
                  <div className="technical-symbol">
                    {coin.symbol.toUpperCase()}
                  </div>

                  <strong>
                    {money(coin.priceUsd)}
                  </strong>

                  <div
                    className={
                      coin.change24h != null &&
                      coin.change24h >= 0
                        ? "positive"
                        : "negative"
                    }
                  >
                    24H{" "}
                    {percent(
                      coin.change24h
                    )}
                  </div>

                  <div className="technical-line">
                    <span>1H</span>

                    <b>
                      {percent(
                        coin.change1h
                      )}
                    </b>
                  </div>

                  <div className="technical-line">
                    <span>7D</span>

                    <b>
                      {percent(
                        coin.change7d
                      )}
                    </b>
                  </div>

                  <div className="technical-line">
                    <span>
                      MARKET CAP
                    </span>

                    <b>
                      {compactMoney(
                        coin.marketCapUsd
                      )}
                    </b>
                  </div>

                  <div className="technical-line">
                    <span>VOLUME</span>

                    <b>
                      {compactMoney(
                        coin.volume24hUsd
                      )}
                    </b>
                  </div>

                </div>
              );
            }
          )}

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            06 — MACRO FLOW
          </span>

          <small>
            EXTERNAL SOURCES
          </small>
        </div>

        <div className="macro-grid">

          <div className="macro-card">
            <span>BTC ETF FLOW</span>

            <strong>—</strong>

            <small>
              CoinGlass / ETF source
              aguardando integração.
            </small>
          </div>

          <div className="macro-card">
            <span>ETH ETF FLOW</span>

            <strong>—</strong>

            <small>
              CoinGlass / ETF source
              aguardando integração.
            </small>
          </div>

          <div className="macro-card">
            <span>SOL ETF FLOW</span>

            <strong>—</strong>

            <small>
              Fonte externa aguardando integração.
            </small>
          </div>

          <div className="macro-card">
            <span>STABLECOIN FLOW</span>

            <strong>—</strong>

            <small>
              DeFiLlama / Artemis
              aguardando integração.
            </small>
          </div>

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            07 — LIQUIDATION MAP
          </span>

          <small>
            BTC / 1D
          </small>
        </div>

        <div className="liquidation-panel">

          <div className="liquidation-axis">
            <span>LOWER LIQUIDITY</span>
            <span>BTC</span>
            <span>UPPER LIQUIDITY</span>
          </div>

          <div className="liquidation-bar">

            <div className="liq-zone">
              83K — 85K
            </div>

            <div className="liq-current">
              BTC

              <strong>
                {money(btc?.priceUsd)}
              </strong>
            </div>

            <div className="liq-zone">
              87.3K — 90.5K
            </div>

          </div>

          <p>
            Mapa conceitual de zonas de
            aceleração de volatilidade. Não
            representa direção futura do preço.
          </p>

        </div>
      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            08 — LP RANGE SCENARIOS
          </span>

          <small>
            NEO™ LIQUIDITY ENGINE
          </small>
        </div>

        <div className="scenario-grid">

          <div className="scenario-card">
            <span>CONSERVADOR</span>

            <strong>WIDE</strong>

            <p>
              Maior durabilidade de range e menor
              necessidade de gestão.
            </p>
          </div>

          <div className="scenario-card active">
            <span>BALANCED</span>

            <strong>MEDIUM</strong>

            <p>
              Equilíbrio entre eficiência de
              capital e durabilidade.
            </p>
          </div>

          <div className="scenario-card danger">
            <span>CONCENTRATED</span>

            <strong>HIGH RISK</strong>

            <p>
              Maior eficiência potencial, porém
              exige gestão frequente.
            </p>
          </div>

        </div>

        <div className="neo-mode">

          <span>NEO MODE</span>

          <strong>
            {riskMode}
          </strong>

          <p>
            Evitar concentração excessiva em
            movimentos de alta volatilidade.
          </p>

        </div>

      </section>

      <section className="hash-section">

        <div className="section-heading">
          <span>
            09 — RAINBOW CONTEXT
          </span>

          <small>
            BTC LONG TERM
          </small>
        </div>

        <div className="rainbow-panel">

          <div className="rainbow-line">
            HISTORICAL LOWER ZONE
          </div>

          <div className="rainbow-line">
            INTERMEDIATE MARKET ZONE
          </div>

          <div className="rainbow-line">
            HIGH HEAT ZONE
          </div>

          <p>
            Indicador exclusivamente contextual.
            Não deve ser utilizado isoladamente
            como gatilho de alocação.
          </p>

        </div>

      </section>

      <footer className="hash-footer">

        <div>
          DeFi.Punks™ HASH REPORT 3.0
        </div>

        <div>
          NEO™ ANALYST // EDIÇÃO DIÁRIA
        </div>

        <div>
          FONTES: COINGECKO · UNISWAP ·
          THE GRAPH · POOL RADAR
        </div>

        <div>
          ESTE RELATÓRIO É EXCLUSIVAMENTE
          EDUCACIONAL E NÃO CONSTITUI
          RECOMENDAÇÃO DE INVESTIMENTO.
        </div>

        <div>
          MERCADOS DE CRIPTOATIVOS ENVOLVEM
          RISCO SUBSTANCIAL DE PERDA.
        </div>

      </footer>

    </div>
  );
}
