from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from quant.arctic_store import arctic_store
from quant.models import (
    DailyBar,
    DailyDataResponse,
    SearchResult,
    StockListResponse,
    StockSummary,
)

router = APIRouter(prefix="/api")


@router.get("/stocks", response_model=StockListResponse)
def list_stocks(
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
):
    symbols = arctic_store.list_symbols()
    total = len(symbols)

    summaries: list[StockSummary] = []
    for code in sorted(symbols)[offset : offset + limit]:
        start, end = arctic_store.get_symbol_date_range(code)
        df = arctic_store.read_symbol(code)
        summaries.append(
            StockSummary(
                code=code,
                start_date=start,
                end_date=end,
                record_count=len(df),
            )
        )

    return StockListResponse(
        total=total,
        limit=limit,
        offset=offset,
        stocks=summaries,
    )


@router.get("/stocks/{code}", response_model=DailyDataResponse)
def get_stock_data(
    code: str,
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
):
    symbols = arctic_store.list_symbols()
    if code not in symbols:
        raise HTTPException(status_code=404, detail=f"Stock {code} not found")

    df = arctic_store.read_symbol(code)

    if start_date:
        df = df[df.index >= start_date]
    if end_date:
        df = df[df.index <= end_date]

    data = [
        DailyBar(
            date=idx.date(),
            open=row["open"],
            high=row["high"],
            low=row["low"],
            close=row["close"],
            pre_close=row["pre_close"],
            change=row["change"],
            pct_chg=row["pct_chg"],
            vol=row["vol"],
            amount=row["amount"],
            adj_factor=row["adj_factor"],
            vwap=row["vwap"],
        )
        for idx, row in df.iterrows()
    ]

    start, end = arctic_store.get_symbol_date_range(code)
    return DailyDataResponse(
        code=code,
        start_date=start,
        end_date=end,
        count=len(data),
        data=data,
    )


@router.get("/search", response_model=list[SearchResult])
def search_stocks(q: str = Query(min_length=1)):
    symbols = arctic_store.list_symbols()
    results = []
    q_upper = q.upper()
    for sym in symbols:
        if q_upper in sym:
            results.append(SearchResult(code=sym, match_type="code"))
        if len(results) >= 20:
            break
    return results
