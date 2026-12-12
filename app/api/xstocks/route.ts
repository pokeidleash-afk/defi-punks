import { NextResponse } from "next/server";

const COINGECKO_API_KEY = process.env.COINGECKO_API_KEY;

const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/coins/markets";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Number(searchParams.get("page") ?? "1");
    const perPage = Math.min(
      Number(searchParams.get("perPage") ?? "100"),
      250
    );

    const headers: HeadersInit = {
      accept: "application/json",
    };

    if (COINGECKO_API_KEY) {
      headers["x-cg-demo-api-key"] = COINGECKO_API_KEY;
    }

    const params = new URLSearchParams({
      vs_currency: "usd",
      order: "market_cap_desc",
      per_page: String(perPage),
      page: String(page),
      sparkline: "false",
      price_change_percentage: "1h,24h,7d,30d",
    });

    const response = await fetch(
      `${COINGECKO_URL}?${params.toString()}`,
      {
        method: "GET",
        headers,
        next: {
          revalidate: 60,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          source: "CoinGecko",
          status: "error",
          httpStatus: response.status,
          message: data?.error || "Erro ao consultar CoinGecko.",
        },
        { status: response.status }
      );
    }

    const xstocks = Array.isArray(data)
      ? data
          .filter((coin: any) => {
            const text = [
              coin.id,
              coin.name,
              coin.symbol,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();

            return (
              text.includes("xstock") ||
              text.includes("tokenized stock") ||
              text.includes("tokenized-stock")
            );
          })
          .map((coin: any, index: number) => ({
            rank: index + 1,
            id: coin.id ?? null,
            name: coin.name ?? null,
            symbol: coin.symbol
              ? String(coin.symbol).toUpperCase()
              : null,
            image: coin.image ?? null,

            priceUsd:
              typeof coin.current_price === "number"
                ? coin.current_price
                : null,

            marketCapUsd:
              typeof coin.market_cap === "number"
                ? coin.market_cap
                : null,

            volume24hUsd:
              typeof coin.total_volume === "number"
                ? coin.total_volume
                : null,

            change1h:
              typeof coin.price_change_percentage_1h_in_currency ===
              "number"
                ? coin.price_change_percentage_1h_in_currency
                : null,

            change24h:
              typeof coin.price_change_percentage_24h_in_currency ===
              "number"
                ? coin.price_change_percentage_24h_in_currency
                : null,

            change7d:
              typeof coin.price_change_percentage_7d_in_currency ===
              "number"
                ? coin.price_change_percentage_7d_in_currency
                : null,

            change30d:
              typeof coin.price_change_percentage_30d_in_currency ===
              "number"
                ? coin.price_change_percentage_30d_in_currency
                : null,
          }))
      : [];

    return NextResponse.json({
      source: "CoinGecko",
      status: "online",
      market: "xStocks",
      page,
      perPage,
      total: xstocks.length,
      updatedAt: new Date().toISOString(),
      assets: xstocks,
    });
  } catch (error) {
    console.error("Xstocks API error:", error);

    return NextResponse.json(
      {
        source: "CoinGecko",
        status: "error",
        message: "Não foi possível consultar os dados de Xstocks.",
      },
      { status: 500 }
    );
  }
}
