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

    return NextResponse.json({
      source: "Robinhood",
      status: "online",
      assets: data,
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
