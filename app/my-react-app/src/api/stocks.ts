const BASE_URL = "/api";

export interface DailyBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  pre_close: number;
  change: number;
  pct_chg: number;
  vol: number;
  amount: number;
  adj_factor: number;
  vwap: number;
}

export interface StockSummary {
  code: string;
  start_date: string;
  end_date: string;
  record_count: number;
}

export interface StockListResponse {
  total: number;
  limit: number;
  offset: number;
  stocks: StockSummary[];
}

export interface DailyDataResponse {
  code: string;
  start_date: string;
  end_date: string;
  count: number;
  data: DailyBar[];
}

export interface SearchResult {
  code: string;
  match_type: string;
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export function fetchStocks(
  limit = 50,
  offset = 0,
): Promise<StockListResponse> {
  return fetchJSON<StockListResponse>(
    `${BASE_URL}/stocks?limit=${limit}&offset=${offset}`,
  );
}

export function fetchStockData(
  code: string,
  startDate?: string,
  endDate?: string,
): Promise<DailyDataResponse> {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);
  const qs = params.toString();
  return fetchJSON<DailyDataResponse>(
    `${BASE_URL}/stocks/${encodeURIComponent(code)}${qs ? `?${qs}` : ""}`,
  );
}

export function searchStocks(q: string): Promise<SearchResult[]> {
  return fetchJSON<SearchResult[]>(
    `${BASE_URL}/search?q=${encodeURIComponent(q)}`,
  );
}
