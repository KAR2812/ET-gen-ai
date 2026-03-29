import { NextResponse } from "next/server";
import yahooFinance from "@/lib/yahoo";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol") || "RELIANCE";
  const range = searchParams.get("range") || "1M";

  const symbolMap: Record<string, string> = {
    RELIANCE: "RELIANCE.NS",
    TCS: "TCS.NS",
    INFY: "INFY.NS",
    "HDFC BANK": "HDFCBANK.NS",
    "ICICI BANK": "ICICIBANK.NS",
    BAJFINANCE: "BAJFINANCE.NS",
    WIPRO: "WIPRO.NS",
    MARUTI: "MARUTI.NS",
    SUNPHARMA: "SUNPHARMA.NS",
    TATAMOTORS: "TATAMOTORS.NS",
    ZOMATO: "ZOMATO.NS",
    NYKAA: "NYKAA.NS",
    PAYTM: "PAYTM.NS",
    ADANIENT: "ADANIENT.NS",
    LT: "LT.NS",
    ULTRACEMCO: "ULTRACEMCO.NS",
    TECHM: "TECHM.NS",
    ONGC: "ONGC.NS",
    COALINDIA: "COALINDIA.NS",
    SBICARD: "SBICARD.NS",
  };

  const querySymbol = symbolMap[symbol] || symbol;

  try {
    const end = new Date();
    const start = new Date();
    let interval = "1d";

    if (range === "1D") {
      start.setDate(end.getDate() - 3);
      interval = "15m";
    } else if (range === "1W") {
      start.setDate(end.getDate() - 7);
      interval = "1h";
    } else if (range === "1M") {
      start.setMonth(end.getMonth() - 1);
      interval = "1d";
    } else if (range === "3M") {
      start.setMonth(end.getMonth() - 3);
      interval = "1d";
    }

    const result = await yahooFinance.chart(querySymbol, {
      period1: start,
      period2: end,
      interval: interval as any,
    });

    const quotes: any[] = (result as any).quotes || [];
    const formatted = quotes
      .filter((q: any) => q.close !== null)
      .map((q: any) => {
        const date = new Date(q.date);
        let label = date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
        if (range === "1D" || range === "1W") {
          label = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        }
        return {
          label,
          open: q.open || 0,
          high: q.high || 0,
          low: q.low || 0,
          close: q.close || 0,
          volume: q.volume || 0,
          isUp: (q.close || 0) >= (q.open || 0),
        };
      });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Error fetching chart data:", error);
    return NextResponse.json({ error: "Failed to fetch chart data" }, { status: 500 });
  }
}
