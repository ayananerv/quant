import { useNavigate } from "react-router-dom";
import SearchBar from "../components/SearchBar";
import StockList from "../components/StockList";

export default function Dashboard() {
  const navigate = useNavigate();

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <SearchBar
          onSelect={(code) =>
            navigate(`/stock/${encodeURIComponent(code)}`)
          }
        />
      </div>
      <h2 style={{ fontSize: 18, marginBottom: 12 }}>All Stocks</h2>
      <StockList
        onSelect={(code) =>
          navigate(`/stock/${encodeURIComponent(code)}`)
        }
      />
    </div>
  );
}
