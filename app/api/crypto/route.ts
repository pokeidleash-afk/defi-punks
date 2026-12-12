import { NextResponse } from "next/server";

const COINGECKO_URL = "https://api.coingecko.com/api/v3/coins/markets";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(
      1,
      Number(searchParams.get("page") || "1")
    );

    const perPage = 250;

    const category = searchParams.get("category") || "";

    const params = new URLSearchParams({
      vs_currency: "usd",
      order: "market_cap_desc",
      per_page: String(perPage),
      page: String(page),
      sparkline: "false",
      price_change_percentage: "1h,24h,7d",
      locale: "en",
    });

    if (category) {
      params.set("category", category);
    }

    const apiKey = process.env.COINGECKO_API_KEY;

    const headers: HeadersInit = {
      accept: "application/json",
    };

    if (apiKey) {
      headers["x-cg-demo-api-key"] = apiKey;
    }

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

    if (!response.ok) {
      const errorText = await response.text();

      return NextResponse.json(
        {
          error: "coingecko_error",
          status: response.status,
          message: errorText,
        },
        {
          status: response.status,
        }
      );
    }

    const data = await response.json();

    const coins = data.map((coin: any, index: number) => ({
      rank:
        coin.market_cap_rank ??
        (page - 1) * perPage + index + 1,

      id: coin.id,

      name: coin.name,

      symbol: String(coin.symbol || "").toUpperCase(),

      image: coin.image,

      priceUsd: coin.current_price,

      marketCapUsd: coin.market_cap,

      marketCapRank: coin.market_cap_rank,

      volume24hUsd: coin.total_volume,

      high24hUsd: coin.high_24h,

      low24hUsd: coin.low_24h,

      priceChange24hUsd: coin.price_change_24h,

      change1h:
        coin.price_change_percentage_1h_in_currency ?? null,

      change24h:
        coin.price_change_percentage_24h_in_currency ??
        coin.price_change_percentage_24h ??
        null,

      change7d:
        coin.price_change_percentage_7d_in_currency ?? null,

      marketCapChange24h:
        coin.market_cap_change_percentage_24h ?? null,

      circulatingSupply: coin.circulating_supply,

      totalSupply: coin.total_supply,

      maxSupply: coin.max_supply,

      ath: coin.ath,

      athChangePercentage: coin.ath_change_percentage,

      atl: coin.atl,

      atlChangePercentage: coin.atl_change_percentage,

      lastUpdated: coin.last_updated,
    }));

    return NextResponse.json({
      source: "CoinGecko",

      updatedAt: new Date().toISOString(),

      page,

      perPage,

      category: category || null,

      hasNext: data.length === perPage,

      coins,
    });
  } catch (error) {
    console.error("CoinGecko API error:", error);

    return NextResponse.json(
      {
        error: "server_error",
        message: "Não foi possível consultar a CoinGecko.",
      },
      {
        status: 500,
      }
    );
  }
}
