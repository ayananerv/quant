from __future__ import annotations


class TestHealth:
    def test_health_returns_ok(self, client):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


class TestSearch:
    def test_search_empty_query_rejected(self, client):
        resp = client.get("/api/search")
        assert resp.status_code == 422

    def test_search_returns_results(self, client):
        resp = client.get("/api/search?q=000001")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        if len(data) > 0:
            assert "000001" in data[0]["code"]

    def test_search_nonexistent_returns_empty(self, client):
        resp = client.get("/api/search?q=ZZZZZZ999999")
        assert resp.status_code == 200
        assert resp.json() == []


class TestStockList:
    def test_list_stocks_default_pagination(self, client):
        resp = client.get("/api/stocks")
        assert resp.status_code == 200
        data = resp.json()
        assert "total" in data
        assert "stocks" in data
        assert data["limit"] == 50
        assert data["offset"] == 0

    def test_list_stocks_custom_pagination(self, client):
        resp = client.get("/api/stocks?limit=5&offset=0")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data["stocks"]) <= 5

    def test_list_stocks_limit_exceeded(self, client):
        resp = client.get("/api/stocks?limit=999")
        assert resp.status_code == 422


class TestStockDetail:
    def test_get_stock_data_valid_code(self, client):
        resp = client.get("/api/stocks/000001.SZ")
        assert resp.status_code == 200
        data = resp.json()
        assert data["code"] == "000001.SZ"
        assert len(data["data"]) > 0

    def test_get_stock_data_invalid_code(self, client):
        resp = client.get("/api/stocks/INVALID.NO")
        assert resp.status_code == 404

    def test_stock_data_has_required_fields(self, client):
        resp = client.get("/api/stocks/000001.SZ")
        assert resp.status_code == 200
        bar = resp.json()["data"][0]
        required = {"date", "open", "high", "low", "close", "vol", "amount"}
        assert required.issubset(set(bar.keys()))
