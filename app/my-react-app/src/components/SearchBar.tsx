import { useState, useCallback, useRef, useEffect } from "react";
import { searchStocks, type SearchResult } from "../api/stocks";

interface SearchBarProps {
  onSelect: (code: string) => void;
}

export default function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    try {
      const r = await searchStocks(q);
      setResults(r);
      setOpen(r.length > 0);
    } catch {
      setResults([]);
    }
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", width: 320 }}>
      <input
        type="text"
        placeholder="Search stock code..."
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          doSearch(e.target.value);
        }}
        style={{
          width: "100%",
          padding: "8px 12px",
          fontSize: 14,
          border: "1px solid #d0d0d0",
          borderRadius: 6,
          outline: "none",
        }}
      />
      {open && results.length > 0 && (
        <ul
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid #e0e0e0",
            borderRadius: 6,
            marginTop: 4,
            padding: 0,
            listStyle: "none",
            maxHeight: 300,
            overflowY: "auto",
            zIndex: 100,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
        >
          {results.map((r) => (
            <li
              key={r.code}
              onClick={() => {
                onSelect(r.code);
                setQuery("");
                setOpen(false);
              }}
              style={{
                padding: "8px 12px",
                cursor: "pointer",
                fontSize: 14,
                borderBottom: "1px solid #f0f0f0",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#f5f5f5")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "transparent")
              }
            >
              {r.code}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
