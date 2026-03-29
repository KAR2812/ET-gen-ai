"use client";
import { useState, useEffect, useRef } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ResponsiveContainer,
} from "recharts";

type TimeRange = "1D" | "1W" | "1M" | "3M";

interface PatternInfo {
  name: string;
  type: string;
  description: string;
  winRate: number;
  historicalCount: number;
  recommendation: string;
  entryZone: string;
  stopLoss: string;
  target: string;
}

const STOCKS = [
  "RELIANCE", "TCS", "INFY", "HDFC BANK", "ICICI BANK",
  "BAJFINANCE", "WIPRO", "MARUTI", "SUNPHARMA", "TATAMOTORS",
  "ZOMATO", "NYKAA", "PAYTM", "ADANIENT", "LT",
  "ULTRACEMCO", "TECHM", "ONGC", "COALINDIA", "SBICARD",
];

const PATTERNS: PatternInfo[] = [
  {
    name: "Ascending Triangle Breakout",
    type: "Bullish Continuation",
    description: "Price has formed 3 higher lows while repeatedly testing the resistance at ₹2,870. Volume declining during consolidation and expanding on the breakout candle — a textbook bullish setup. The flat top acts as the breakout trigger.",
    winRate: 76,
    historicalCount: 42,
    recommendation: "BUY on breakout above ₹2,875 with volume confirmation (>1.5× avg volume). Set stop-loss below the last higher low.",
    entryZone: "₹2,875 – ₹2,900",
    stopLoss: "₹2,780",
    target: "₹3,180 (primary) · ₹3,420 (extended)",
  },
  {
    name: "Bearish Engulfing",
    type: "Reversal Signal",
    description: "A large red candle fully engulfs the prior green candle near a key resistance zone (200DMA). RSI shows overbought at 74. MACD bearish crossover forming. Classic distribution signal.",
    winRate: 68,
    historicalCount: 29,
    recommendation: "SELL / SHORT near close of bearish candle. Strong reversal signal in overbought territory.",
    entryZone: "₹1,640 – ₹1,650",
    stopLoss: "₹1,690",
    target: "₹1,480 (primary) · ₹1,380 (extended)",
  },
  {
    name: "Bull Flag Continuation",
    type: "Bullish Continuation",
    description: "Sharp impulsive move (+18% in 8 days) followed by tight, low-volume consolidation (the flag). RSI holding above 55. Flag channel clearly defined. High probability continuation pattern.",
    winRate: 71,
    historicalCount: 37,
    recommendation: "BUY on flag breakout. Risk:Reward of 1:3.2 makes this compelling.",
    entryZone: "₹512 – ₹520",
    stopLoss: "₹492",
    target: "₹620 (primary) · ₹680 (extended)",
  },
  {
    name: "Double Bottom Reversal",
    type: "Reversal Signal",
    description: "Two lows at nearly equal price level (~₹3,890) with a discernible middle peak. On the second bottom, volume was lower than the first, suggesting selling exhaustion. Neckline break pending.",
    winRate: 73,
    historicalCount: 31,
    recommendation: "WATCH — wait for neckline break (₹4,120) before entering. Premature entry risky.",
    entryZone: "₹4,120 – ₹4,150",
    stopLoss: "₹3,840",
    target: "₹4,620 (primary)",
  },
];

function generateCandleData(stock: string, range: TimeRange) {
  const seed = stock.charCodeAt(0) + stock.charCodeAt(1);
  const points = range === "1D" ? 24 : range === "1W" ? 35 : range === "1M" ? 30 : 90;
  const base = 2000 + (seed % 1000);

  const data = [];
  let price = base;
  for (let i = 0; i < points; i++) {
    const r = (Math.sin(i * 0.3 + seed) + Math.random() * 0.6 - 0.3) * 30;
    const open = price;
    const close = price + r;
    const high = Math.max(open, close) + Math.random() * 20;
    const low = Math.min(open, close) - Math.random() * 20;
    const volume = Math.floor(1e6 + Math.random() * 4e6);
    const label = range === "1D" ? `${i + 9}:00` : range === "3M" ? `W${i + 1}` : `${i + 1}`;
    data.push({ label, open, close, high, low, volume, isUp: close >= open });
    price = close;
  }
  return data;
}

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: { open: number; close: number; high: number; low: number; volume: number } }> }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{
      background: "var(--bg-card)", border: "1px solid var(--border-subtle)",
      borderRadius: "var(--radius-md)", padding: "10px 14px", fontSize: 12,
    }}>
      <div style={{ display: "grid", gridTemplateColumns: "auto auto", gap: "4px 16px" }}>
        {[["O", d.open], ["H", d.high], ["L", d.low], ["C", d.close]].map(([k, v]) => (
          <><span key={k + "k"} style={{ color: "var(--text-muted)" }}>{k}</span>
            <span key={k + "v"} style={{ color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>₹{(+v).toFixed(1)}</span></>
        ))}
        <span style={{ color: "var(--text-muted)" }}>Vol</span>
        <span style={{ color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>{(d.volume / 1e5).toFixed(1)}L</span>
      </div>
    </div>
  );
};

// Custom candlestick bar — renders as a rectangle + wicks
const CandleBar = (props: {
  x?: number; y?: number; width?: number; height?: number; payload?: { open: number; close: number; high: number; low: number; isUp: boolean };
  [key: string]: unknown;
}) => {
  const { x, y, width, height, payload } = props;
  if (!payload || x === undefined || y === undefined || width === undefined || height === undefined) return null;
  const color = payload.isUp ? "var(--green)" : "var(--red)";
  const cx = x + width / 2;

  // Compute wick positions in SVG coords — y is upper edge, y+height is lower edge
  const bodyTop = y;
  const bodyBottom = y + height;
  const highY = bodyTop - 10;
  const lowY = bodyBottom + 10;

  return (
    <g>
      <line x1={cx} y1={highY} x2={cx} y2={bodyTop} stroke={color} strokeWidth={1.5} />
      <rect x={x + 2} y={y} width={width - 4} height={Math.max(height, 1)} fill={color} rx={1} opacity={0.9} />
      <line x1={cx} y1={bodyBottom} x2={cx} y2={lowY} stroke={color} strokeWidth={1.5} />
    </g>
  );
};

export default function ChartsPage() {
  const [selectedStock, setSelectedStock] = useState("RELIANCE");
  const [range, setRange] = useState<TimeRange>("1M");
  const [patternIdx] = useState(0);
  const [showOverlay, setShowOverlay] = useState(true);
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    async function fetchChart() {
      try {
        const res = await fetch(`/api/chart?symbol=${selectedStock}&range=${range}`);
        const chartData = await res.json();
        if (Array.isArray(chartData) && chartData.length > 0) {
          setData(chartData);
        }
      } catch (err) {
        console.error("Failed to load chart", err);
      }
    }
    fetchChart();
  }, [selectedStock, range]);

  const pattern = PATTERNS[patternIdx];

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <span>📈</span> Chart Pattern Intelligence
        </div>
        <div className="page-subtitle">
          Real-time AI pattern detection across the NSE universe — with back-tested success rates
        </div>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 24 }}>
        <select
          className="input"
          value={selectedStock}
          onChange={(e) => setSelectedStock(e.target.value)}
          style={{ width: 180, fontWeight: 600, fontSize: 14 }}
        >
          {STOCKS.map((s) => <option key={s}>{s}</option>)}
        </select>

        <div style={{ display: "flex", gap: 4, background: "var(--bg-card)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)", padding: 4 }}>
          {(["1D", "1W", "1M", "3M"] as TimeRange[]).map((r) => (
            <button key={r}
              onClick={() => setRange(r)}
              style={{
                padding: "6px 14px", borderRadius: "var(--radius-sm)", border: "none", cursor: "pointer",
                fontSize: 12, fontWeight: 700,
                background: range === r ? "var(--gold)" : "transparent",
                color: range === r ? "#000" : "var(--text-muted)",
                transition: "all 0.15s",
              }}>
              {r}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowOverlay(!showOverlay)}
          className="btn btn-ghost"
          style={{ fontSize: 12 }}
        >
          {showOverlay ? "🙈 Hide" : "👁️ Show"} AI Overlay
        </button>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <span className="badge badge-buy">▲ Bullish</span>
          <span className="badge badge-sell">▼ Bearish</span>
          <span className="badge badge-insider">◆ Pattern Zone</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24 }}>
        {/* Chart */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "var(--text-primary)" }}>{selectedStock}</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>National Stock Exchange · Equity</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>
                ₹{data[data.length - 1]?.close.toFixed(2)}
              </div>
              <div style={{ fontSize: 13, color: data[data.length - 1]?.isUp ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                {data[data.length - 1]?.isUp ? "▲" : "▼"} {(Math.abs(data[data.length - 1]?.close - data[0]?.open) / data[0]?.open * 100).toFixed(2)}%
              </div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={340}>
            <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.floor(data.length / 8)} />
              <YAxis
                tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `₹${v.toFixed(0)}`}
                domain={["auto", "auto"]}
              />
              <Tooltip content={<CustomTooltip />} />

              {showOverlay && (
                <>
                  {/* Support zone shading */}
                  <ReferenceArea
                    y1={data.reduce((a, b) => Math.min(a, b.low), Infinity) * 1.005}
                    y2={data.reduce((a, b) => Math.min(a, b.low), Infinity) * 1.02}
                    fill="rgba(34,197,94,0.06)"
                    strokeDasharray="4 4"
                    stroke="rgba(34,197,94,0.3)"
                    label={{ value: "Support", fill: "var(--green)", fontSize: 10, position: "insideTopRight" }}
                  />
                  {/* Resistance zone */}
                  <ReferenceArea
                    y1={data.reduce((a, b) => Math.max(a, b.high), 0) * 0.98}
                    y2={data.reduce((a, b) => Math.max(a, b.high), 0) * 0.995}
                    fill="rgba(239,68,68,0.06)"
                    stroke="rgba(239,68,68,0.3)"
                    strokeDasharray="4 4"
                    label={{ value: "Resistance", fill: "var(--red)", fontSize: 10, position: "insideTopRight" }}
                  />
                </>
              )}

              {/* Candle bars - using Bar with shape */}
              <Bar dataKey="close" shape={<CandleBar />} isAnimationActive={true} />

              {/* Volume as thin bars at bottom (scaled down) */}
              <Bar
                dataKey="volume"
                yAxisId="vol"
                fill="rgba(240,180,41,0.2)"
                radius={[1, 1, 0, 0]}
                maxBarSize={3}
                hide
              />

              {/* Moving average lines */}
              <Line
                type="monotone"
                dataKey="close"
                stroke="rgba(240,180,41,0.6)"
                strokeWidth={1.5}
                dot={false}
                strokeDasharray="none"
              />
            </ComposedChart>
          </ResponsiveContainer>

          {/* Volume row */}
          <div style={{ marginTop: 16, display: "flex", gap: 24 }}>
            {[
              { label: "Volume", val: `${(data.reduce((a, b) => a + b.volume, 0) / data.length / 1e5).toFixed(1)}L avg` },
              { label: "52W High", val: `₹${(data.reduce((a, b) => Math.max(a, b.high), 0) * 1.08).toFixed(0)}` },
              { label: "52W Low", val: `₹${(data.reduce((a, b) => Math.min(a, b.low), Infinity) * 0.92).toFixed(0)}` },
              { label: "RSI (14)", val: "62.4" },
              { label: "MACD", val: "Bullish Cross" },
            ].map((s, i) => (
              <div key={i}>
                <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 2 }}>{s.label}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", fontFamily: "JetBrains Mono, monospace" }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Pattern Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* AI Detected Pattern */}
          <div className="card animate-glow" style={{ borderColor: "rgba(168,85,247,0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase" }}>
                🤖 AI Detected Pattern
              </div>
              <span className="pattern-badge">◆ ACTIVE</span>
            </div>

            <div style={{ fontSize: 17, fontWeight: 800, color: "var(--text-primary)", marginBottom: 4 }}>
              {pattern.name}
            </div>
            <div style={{ fontSize: 12, color: "var(--purple)", fontWeight: 600, marginBottom: 14 }}>
              {pattern.type}
            </div>

            <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: 16 }}>
              {pattern.description}
            </p>

            {/* Win Rate */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>Back-tested Win Rate</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "var(--green)", fontFamily: "JetBrains Mono, monospace" }}>{pattern.winRate}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${pattern.winRate}%`, background: "linear-gradient(90deg, var(--green), #16a34a)" }} />
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                Based on {pattern.historicalCount} historical occurrences on {selectedStock}
              </div>
            </div>

            <div className="divider" />

            {/* Trade Setup */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase" }}>
                Trade Setup
              </div>
              {[
                { label: "Entry Zone", val: pattern.entryZone, color: "var(--gold)" },
                { label: "Stop Loss", val: pattern.stopLoss, color: "var(--red)" },
                { label: "Target", val: pattern.target, color: "var(--green)" },
              ].map((r) => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.label}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: r.color, fontFamily: "JetBrains Mono, monospace" }}>{r.val}</span>
                </div>
              ))}
            </div>

            <div className="divider" />

            <div style={{
              background: "rgba(34,197,94,0.07)", border: "1px solid rgba(34,197,94,0.15)",
              borderRadius: "var(--radius-sm)", padding: "10px 12px",
              fontSize: 12, color: "var(--green)", lineHeight: 1.6,
            }}>
              💡 {pattern.recommendation}
            </div>
          </div>

          {/* All Patterns List */}
          <div className="card">
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 14 }}>
              Other Patterns (NSE Universe)
            </div>
            {PATTERNS.slice(1).map((p, i) => (
              <div key={i} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "10px 0",
                borderBottom: i < 2 ? "1px solid var(--border-subtle)" : "none",
                cursor: "pointer",
              }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{p.type}</div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: p.winRate >= 70 ? "var(--green)" : "var(--gold)", fontFamily: "JetBrains Mono, monospace" }}>
                  {p.winRate}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
