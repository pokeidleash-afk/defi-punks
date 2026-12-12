import { NextResponse } from "next/server";

const ROBINHOOD_URL = "https://api.robinhood.com/rhj/assets";

export async function GET() {
  try {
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
          details: data,
        },
        { status: response.status }
      );
    }

    const assets = (data?.assets ?? []).map((asset: any) => {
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
        transporterEnabled: deployment.transporterEnabled ?? false,
        replicatorEnabled: deployment.replicatorEnabled ?? false,
        logoUrl: asset.logoUrl ?? null,
        trading: {
          market: asset.tradingCapabilities?.market ?? null,
          extended: asset.tradingCapabilities?.extended ?? null,
          overnight: asset.tradingCapabilities?.overnight ?? null,
        },
      };
    });

    return NextResponse.json({
      source: "Robinhood",
      status: "online",
      network: "Robinhood Chain",
      chainId: 4663,
      totalAssets: assets.length,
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
