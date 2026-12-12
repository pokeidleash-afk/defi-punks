import { NextResponse } from "next/server";

export async function GET() {
  try {
    const apiKey = process.env.THE_GRAPH_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          source: "The Graph",
          error: "THE_GRAPH_API_KEY não configurada.",
        },
        { status: 500 }
      );
    }

    const query = `
      {
        __schema {
          queryType {
            name
          }
        }
      }
    `;

    const response = await fetch(
      "https://gateway.thegraph.com/api/" + apiKey + "/subgraphs/id/PLACEHOLDER",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    return NextResponse.json({
      source: "The Graph",
      status: response.ok ? "online" : "error",
      httpStatus: response.status,
      data,
    });
  } catch (error) {
    console.error("The Graph error:", error);

    return NextResponse.json(
      {
        source: "The Graph",
        error: "Não foi possível consultar o The Graph.",
      },
      { status: 500 }
    );
  }
}
