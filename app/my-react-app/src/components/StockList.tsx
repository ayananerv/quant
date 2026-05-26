import { useEffect, useState } from "react";
import { fetchStocks, type StockSummary } from "../api/stocks";

interface StockListProps {
  onSelect: (code: string) => void;
}

export default function StockList({ onSelect }: StockListProps) {
  const [stocks, setStocks] = useState<StockSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const limit = 50;

  useEffect(() => {
    let cancelled = false;
    fetchStocks(limit, offset)
      .then((r) => {
        if (!cancelled) {
          setStocks(r.stocks);
          setTotal(r.total);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [offset]);

  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(offset / limit) + 1;

  return (
    <div>
      {loading ? (
        <p style={{ color: "#888" }}>Loading...</p>
      ) : (
        <>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  borderBottom: "2px solid #e0e0e0",
                  textAlign: "left",
                }}
              >
                <th style={{ padding: "8px 12px" }}>Code</th>
                <th style={{ padding: "8px 12px" }}>Start Date</th>
                <th style={{ padding: "8px 12px" }}>End Date</th>
                <th style={{ padding: "8px 12px", textAlign: "right" }}>
                  Records
                </th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((s) => (
                <tr
                  key={s.code}
                  onClick={() => onSelect(s.code)}
                  style={{
                    borderBottom: "1px solid #f0f0f0",
                    cursor: "pointer",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "#f9f9f9")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "transparent")
                  }
                >
                  <td
                    style={{
                      padding: "8px 12px",
                      fontWeight: 600,
                      color: "#2563eb",
                    }}
                  >
                    {s.code}
                  </td>
                  <td style={{ padding: "8px 12px" }}>{s.start_date}</td>
                  <td style={{ padding: "8px 12px" }}>{s.end_date}</td>
                  <td style={{ padding: "8px 12px", textAlign: "right" }}>
                    {s.record_count.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 8,
              marginTop: 16,
            }}
          >
            <button
              disabled={offset === 0}
              onClick={() => setOffset((o) => Math.max(0, o - limit))}
              style={paginationBtnStyle}
            >
              Previous
            </button>
            <span style={{ padding: "6px 0", fontSize: 14 }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={offset + limit >= total}
              onClick={() => setOffset((o) => o + limit)}
              style={paginationBtnStyle}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const paginationBtnStyle: React.CSSProperties = {
  padding: "6px 16px",
  border: "1px solid #d0d0d0",
  borderRadius: 6,
  background: "#fff",
  cursor: "pointer",
  fontSize: 14,
};
