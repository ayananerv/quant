import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { DailyBar } from "../api/stocks";

interface StockChartProps {
  data: DailyBar[];
}

function formatVolume(v: number): string {
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}亿`;
  if (v >= 1e4) return `${(v / 1e4).toFixed(0)}万`;
  return String(v);
}

export default function StockChart({ data }: StockChartProps) {
  if (data.length === 0) {
    return <p style={{ color: "#888" }}>No data to display.</p>;
  }

  const chartData = data.map((d) => ({
    date: d.date,
    open: d.open,
    high: d.high,
    low: d.low,
    close: d.close,
    volume: d.vol,
  }));

  const prices = chartData.flatMap((d) => [d.low, d.high]);
  const priceMin = Math.min(...prices);
  const priceMax = Math.max(...prices);
  const pricePadding = (priceMax - priceMin) * 0.05;

  return (
    <div>
      <h3 style={{ fontSize: 16, marginBottom: 8 }}>Price Chart</h3>
      <div style={{ width: "100%", height: 400 }}>
        <ResponsiveContainer>
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis
              yAxisId="price"
              domain={[priceMin - pricePadding, priceMax + pricePadding]}
              tick={{ fontSize: 11 }}
              tickFormatter={(v: number) => v.toFixed(1)}
            />
            <YAxis
              yAxisId="volume"
              orientation="right"
              tick={{ fontSize: 11 }}
              tickFormatter={formatVolume}
            />
            <Tooltip />
            <Legend />
            <Bar
              yAxisId="volume"
              dataKey="volume"
              fill="#e0e0e0"
              name="Volume"
              opacity={0.6}
            />
            <Line
              yAxisId="price"
              type="monotone"
              dataKey="close"
              stroke="#2563eb"
              dot={false}
              name="Close"
              strokeWidth={1.5}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
