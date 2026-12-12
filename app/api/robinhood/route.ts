import { NextResponse } from "next/server";

const ROBINHOOD_URL = "https://api.robinhood.com/rhj/assets";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Number(searchParams.get("page") ?? "1");
    const limit = Math.min(
      Number(searchParams.get("limit") ?? "25"),
      100
    );

    const response = await fetch(ROBINHOOD_URL, {
      method: "GET",
      headers: {
        accept: "application/json",
      },
      next: {
        revalidate: 60,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          source: "Robinhood",
          status: "error",
          httpStatus: response.status,
        },
        { status: response.status }
      );
    }

    const allAssets = (data?.assets ?? []).map((asset: any) => {
      const deployment = asset.deployments?.[0] ?? {};

      return {
        symbol: asset.tokenSymbol ?? null,
        name: asset.tokenName ?? null,
        status: asset.status ?? null,
        contractAddress: deployment.contractAddress ?? null,
        chainId: deployment.chainId ?? null,
        network: deployment.networkName ?? null,
        decimals: asset.tokenDecimals ?? null,
        isin: asset.isin ?? null,
        multiplier: asset.currentMultiplier ?? null,
        logoUrl: asset.logoUrl ?? null,
      };
    });

    const start = (page - 1) * limit;
    const assets = allAssets.slice(start, start + limit);

    return NextResponse.json({
      source: "Robinhood",
      status: "online",
      network: "Robinhood Chain",
      chainId: 4663,
      page,
      limit,
      totalAssets: allAssets.length,
      totalPages: Math.ceil(allAssets.length / limit),
      assets,
    });
  } catch (error) {
    console.error("Robinhood API error:", error);

    return NextResponse.json(
      {
        source: "Robinhood",
        status: "error",
        message: "Não foi possível consultar a Robinhood.",
      },
      { status: 500 }
    );
  }
}
