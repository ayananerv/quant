import { Link, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 16px" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 0",
          borderBottom: "1px solid #e0e0e0",
        }}
      >
        <Link
          to="/"
          style={{
            fontSize: 20,
            fontWeight: 700,
            textDecoration: "none",
            color: "#1a1a1a",
          }}
        >
          A-Share Quant
        </Link>
      </header>
      <main style={{ padding: "24px 0" }}>
        <Outlet />
      </main>
    </div>
  );
}
