from __future__ import annotations

from datetime import date

from pydantic import BaseModel


class DailyBar(BaseModel):
    date: date
    open: float
    high: float
    low: float
    close: float
    pre_close: float
    change: float
    pct_chg: float
    vol: float
    amount: float
    adj_factor: float
    vwap: float


class StockSummary(BaseModel):
    code: str
    start_date: date
    end_date: date
    record_count: int


class DailyDataResponse(BaseModel):
    code: str
    start_date: date
    end_date: date
    count: int
    data: list[DailyBar]


class StockListResponse(BaseModel):
    total: int
    limit: int
    offset: int
    stocks: list[StockSummary]


class SearchResult(BaseModel):
    code: str
    match_type: str
