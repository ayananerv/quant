import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchStockData, type DailyDataResponse } from "../api/stocks";
import StockChart from "../components/StockChart";

export default function StockDetail() {
  const { code } = useParams<{ code: string }>();
  const [data, setData] = useState<DailyDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    fetchStockData(code)
      .then((r) => { if (!cancelled) setData(r); })
      .catch((e: Error) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [code]);

  if (loading) {
    return <p style={{ color: "#888" }}>Loading {code}...</p>;
  }

  if (error || !data) {
    return (
      <div>
        <p style={{ color: "#e53e3e" }}>
          Error: {error || "Stock not found"}
        </p>
        <Link to="/" style={{ color: "#2563eb" }}>
          Back to dashboard
        </Link>
      </div>
    );
  }

  const latest = data.data[data.data.length - 1];

  return (
    <div>
      <Link
        to="/"
        style={{
          color: "#2563eb",
          fontSize: 14,
          marginBottom: 16,
          display: "inline-block",
        }}
      >
        &larr; Back to all stocks
      </Link>
      <h1 style={{ fontSize: 24, marginBottom: 4 }}>{data.code}</h1>
      <p style={{ color: "#666", marginBottom: 24 }}>
        {data.start_date} ~ {data.end_date} &middot;{" "}
        {data.count.toLocaleString()} records
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 32,
        }}
      >
        {latest && (
          <>
            <StatCard label="Latest Close" value={latest.close.toFixed(2)} />
            <StatCard
              label="Change"
              value={`${latest.change > 0 ? "+" : ""}${latest.change.toFixed(2)}`}
              color={latest.change >= 0 ? "#16a34a" : "#e53e3e"}
            />
            <StatCard
              label="Change %"
              value={`${latest.pct_chg > 0 ? "+" : ""}${latest.pct_chg.toFixed(2)}%`}
              color={latest.pct_chg >= 0 ? "#16a34a" : "#e53e3e"}
            />
            <StatCard label="Open" value={latest.open.toFixed(2)} />
            <StatCard label="High" value={latest.high.toFixed(2)} />
            <StatCard label="Low" value={latest.low.toFixed(2)} />
          </>
        )}
        <StatCard
          label="All-Time Records"
          value={data.count.toLocaleString()}
        />
      </div>

      <div style={{ marginBottom: 32 }}>
        <StockChart data={data.data} />
      </div>

      <details>
        <summary style={{ cursor: "pointer", fontSize: 16, marginBottom: 12 }}>
          Raw Data Table (last 20 rows)
        </summary>
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "2px solid #e0e0e0",
                  textAlign: "right",
                }}
              >
                <th style={{ padding: "4px 8px", textAlign: "left" }}>Date</th>
                <th style={{ padding: "4px 8px" }}>Open</th>
                <th style={{ padding: "4px 8px" }}>High</th>
                <th style={{ padding: "4px 8px" }}>Low</th>
                <th style={{ padding: "4px 8px" }}>Close</th>
                <th style={{ padding: "4px 8px" }}>Change%</th>
                <th style={{ padding: "4px 8px" }}>Volume</th>
                <th style={{ padding: "4px 8px" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.data
                .slice(-20)
                .reverse()
                .map((row) => (
                  <tr
                    key={row.date}
                    style={{
                      borderBottom: "1px solid #f0f0f0",
                      textAlign: "right",
                    }}
                  >
                    <td style={{ padding: "4px 8px", textAlign: "left" }}>
                      {row.date}
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.open.toFixed(2)}
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.high.toFixed(2)}
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.low.toFixed(2)}
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.close.toFixed(2)}
                    </td>
                    <td
                      style={{
                        padding: "4px 8px",
                        color: row.pct_chg >= 0 ? "#16a34a" : "#e53e3e",
                      }}
                    >
                      {row.pct_chg > 0 ? "+" : ""}
                      {row.pct_chg.toFixed(2)}%
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.vol.toLocaleString()}
                    </td>
                    <td style={{ padding: "4px 8px" }}>
                      {row.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div
      style={{
        padding: "12px 16px",
        border: "1px solid #e0e0e0",
        borderRadius: 8,
        background: "#fafafa",
      }}
    >
      <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 700,
          color: color || "#1a1a1a",
        }}
      >
        {value}
      </div>
    </div>
  );
}
