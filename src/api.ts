/**
* Client for the Yield Sync API.
*
* @dev Every request goes through one axios instance that adds the stored token as a Bearer header. The server answers
* errors as { "error": "message" }; use errorMessage() to show them.
*/
import axios from "axios";
import type { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";


/**
* Server origin. In development the API runs separately on port 8080; in production the frontend is served from the
* same origin (server.js proxies /api), so requests stay relative.
*/
export const API_BASE_URL: string = import.meta.env.MODE === "development" ? "http://localhost:8080" : "";

const TOKEN_KEY = "authToken";


/* Types (mirror server responses) */

export type User = {
	id: number,
	email: string,
	admin: boolean,
	verified: boolean,
	created: string,
};

export type Portfolio = {
	id: number,
	user_id: number,
	name: string,
	created: string,
};

export type Position = {
	id: number,
	asset_id: number,
	type: "security" | "cryptocurrency",
	name: string,
	symbol: string | null,
	exchange: string | null,
	cik: string | null,
	coingecko_id: string | null,
	/** Last known price; null when there is none (cryptocurrencies, or a stock nothing has priced yet) */
	price: number | null,
	balance: number,
	percent_allocation: number,
	sector: string,
	industry: string,
	sector_override: string | null,
	industry_override: string | null,
	/** industry_override if set, otherwise industry */
	effective_industry: string,
	/** sector_override if set, otherwise sector */
	effective_sector: string,
	created: string | null,
};

export type SectorSummary = {
	sector: string,
	/** Share of the portfolio value held in this (effective) sector */
	actual_percent: number,
	target_percent: number | null,
};

export type IndustrySummary = {
	industry: string,
	/** The sector these holdings or this target are in */
	sector: string,
	/** This industry's share of its sector's value, 0 to 100 */
	actual_percent: number,
	/** Optional; null when none is set */
	target_percent: number | null,
};

export type PortfolioDetail = {
	portfolio: Portfolio,
	positions: Position[],
	total_percent_allocation: number,
	sectors: SectorSummary[],
	industries: IndustrySummary[],
};

export type SectorAllocation = {
	sector: string,
	percent_allocation: number,
};

export type StockSummary = {
	asset_id: number,
	cik: string,
	name: string,
	sector: string,
	industry: string,
	symbol: string,
	exchange: string,
};

export type Address = {
	street1: string | null,
	street2: string | null,
	city: string | null,
	state: string | null,
	zip: string | null,
	country: string | null,
};

export type Fact = {
	value: number,
	period_end: string,
	accession_number: string,
};

export type Stock = {
	asset_id: number,
	cik: string,
	name: string,
	sector: string,
	industry: string,
	symbol: string | null,
	exchange: string | null,
	tickers: { ticker: string, exchange: string }[],
	sic: string | null,
	ein: string | null,
	entity_type: string | null,
	ipo_date: string | null,
	ceo: string | null,
	full_time_employees: number,
	website: string | null,
	phone: string | null,
	description: string | null,
	business_address: Address,
	mailing_address: Address,
	latest_facts: {
		shares_outstanding: Fact | null,
		assets: Fact | null,
		liabilities: Fact | null,
	},
	updated_at: string,
};

export type Earnings = {
	report_date: string,
	eps_estimated: number | null,
	eps_actual: number | null,
	revenue_estimated: number | null,
	revenue_actual: number | null,
	/** Negative for a loss */
	net_income_actual: number | null,
	/** Negative when operations used cash */
	operating_cash_flow_actual: number | null,
	accession_number: string | null,
};

export type Candle = {
	open: number,
	close: number,
	high: number,
	low: number,
	volume: number,
	start: string,
	end: string,
	unix_ms_start: number,
	unix_ms_end: number,
};

/** Candle timeframes the server stores, in minutes */
export type Timeframe = 1 | 3 | 5 | 15 | 60 | 1440;

export type Cryptocurrency = {
	asset_id: number,
	/** CoinGecko id */
	id: string,
	symbol: string,
	name: string,
	sector: string,
	industry: string,
	updated_at: string,
};

export type NewPosition = (
	{ cik: string } | { coingecko_id: string } | { asset_id: number }
) & {
	percent_allocation: number,
	balance: number,
	sector_override?: string | null,
};

export type PositionChanges = {
	percent_allocation?: number,
	balance?: number,
	/** null clears the override */
	sector_override?: string | null,
	/** Also decides the sector; null clears it */
	industry_override?: string | null,
};


/* Token */

export function getToken(): string | null
{
	return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void
{
	localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void
{
	localStorage.removeItem(TOKEN_KEY);
}


let unauthorizedHandler: (() => void) | null = null;

/**
* Called when a request that carried a token is answered 401 (expired or invalid token). The App store uses this to log
* out.
*/
export function onUnauthorized(handler: () => void): void
{
	unauthorizedHandler = handler;
}


/* HTTP */

const http = axios.create({
	baseURL: `${API_BASE_URL}/api`,
});

http.interceptors.request.use((config: InternalAxiosRequestConfig) =>
{
	const token: string | null = getToken();

	if (token)
	{
		config.headers.Authorization = `Bearer ${token}`;
	}

	return config;
});

http.interceptors.response.use(
	(response: AxiosResponse) =>
	{
		return response;
	},
	(error: AxiosError) =>
	{
		const sentToken: boolean = !!error.config?.headers?.Authorization;

		if (error.response?.status === 401 && sentToken)
		{
			clearToken();

			unauthorizedHandler?.();
		}

		return Promise.reject(error);
	}
);


/**
* Human-readable message for a failed request
*/
export function errorMessage(error: unknown, fallback = "Something went wrong."): string
{
	if (axios.isAxiosError(error))
	{
		const data = error.response?.data as { error?: string } | undefined;

		if (data?.error)
		{
			return data.error;
		}

		if (error.response?.status === 401)
		{
			return "Please log in.";
		}

		if (!error.response)
		{
			return "Could not reach the server.";
		}
	}

	return error instanceof Error && error.message ? error.message : fallback;
}

/**
* Decimal fields from number inputs arrive as strings; send numbers
*/
function num(value: number | string): number
{
	return typeof value === "number" ? value : Number(value);
}


/* Status */

export type ServerStatus = {
	name: string,
	version: string,
	timestamp: string,
	/** Mirrors ENABLE_USER_CREATION on the server */
	user_creation_enabled: boolean,
};

export async function getStatus(): Promise<ServerStatus>
{
	return (await http.get<ServerStatus>("")).data;
}

export async function getSectors(): Promise<string[]>
{
	return (await http.get<string[]>("/sector")).data;
}


export async function getIndustries(): Promise<string[]>
{
	return (await http.get<string[]>("/industry")).data;
}


/* User */

export async function login(email: string, password: string): Promise<{ token: string, user: User }>
{
	return (await http.post("/user/login", { email, password })).data;
}

export async function register(email: string, password: string): Promise<void>
{
	await http.post("/user/register", { email, password });
}

export async function getProfile(): Promise<User>
{
	return (await http.get<User>("/user")).data;
}


/* Portfolio */

export async function listPortfolios(): Promise<Portfolio[]>
{
	return (await http.get<Portfolio[]>("/portfolio")).data;
}

export async function createPortfolio(name: string): Promise<Portfolio>
{
	return (await http.post<Portfolio>("/portfolio", { name })).data;
}

export async function getPortfolio(id: number | string): Promise<PortfolioDetail>
{
	const detail: PortfolioDetail = (await http.get<PortfolioDetail>(`/portfolio/${id}`)).data;

	// The server reports an unpriced stock as 0; treat it as no price so it is not shown or summed as $0
	for (const position of detail.positions)
	{
		if (position.price !== null && !(Number(position.price) > 0))
		{
			position.price = null;
		}
	}

	return detail;
}

export async function renamePortfolio(id: number | string, name: string): Promise<Portfolio>
{
	return (await http.put<Portfolio>(`/portfolio/${id}`, { name })).data;
}

export async function deletePortfolio(id: number | string): Promise<void>
{
	await http.delete(`/portfolio/${id}`);
}


/* Positions */

export async function addPosition(portfolioId: number | string, position: NewPosition): Promise<{ id: number }>
{
	return (
		await http.post(
			`/portfolio/${portfolioId}/position`,
			{
				...position,
				percent_allocation: num(position.percent_allocation),
				balance: num(position.balance),
			}
		)
	).data;
}

export async function updatePosition(
	portfolioId: number | string,
	positionId: number,
	changes: PositionChanges,
): Promise<void>
{
	const body: PositionChanges = { ...changes };

	if (body.percent_allocation !== undefined)
	{
		body.percent_allocation = num(body.percent_allocation);
	}

	if (body.balance !== undefined)
	{
		body.balance = num(body.balance);
	}

	await http.put(`/portfolio/${portfolioId}/position/${positionId}`, body);
}

export async function deletePosition(portfolioId: number | string, positionId: number): Promise<void>
{
	await http.delete(`/portfolio/${portfolioId}/position/${positionId}`);
}


/* Sector allocation targets */

export async function listSectorAllocations(portfolioId: number | string): Promise<SectorAllocation[]>
{
	return (await http.get<SectorAllocation[]>(`/portfolio/${portfolioId}/sector-allocation`)).data;
}

/**
* Create or update the target for a sector
*/
export async function setSectorAllocation(
	portfolioId: number | string,
	sector: string,
	percentAllocation: number | string,
): Promise<void>
{
	await http.put(
		`/portfolio/${portfolioId}/sector-allocation/${encodeURIComponent(sector)}`,
		{ percent_allocation: num(percentAllocation) }
	);
}

export async function deleteSectorAllocation(portfolioId: number | string, sector: string): Promise<void>
{
	await http.delete(`/portfolio/${portfolioId}/sector-allocation/${encodeURIComponent(sector)}`);
}


export async function setIndustryAllocation(
	portfolioId: number | string,
	sector: string,
	industry: string,
	percentAllocation: number | string,
): Promise<void>
{
	await http.put(
		`/portfolio/${portfolioId}/industry-allocation/${encodeURIComponent(sector)}/${encodeURIComponent(industry)}`,
		{ percent_allocation: num(percentAllocation) }
	);
}

export async function deleteIndustryAllocation(portfolioId: number | string, sector: string, industry: string): Promise<void>
{
	await http.delete(
		`/portfolio/${portfolioId}/industry-allocation/${encodeURIComponent(sector)}/${encodeURIComponent(industry)}`
	);
}


/* Watchlists */

export type Watchlist = {
	id: number,
	user_id: number,
	name: string,
	created: string,
};

export type WatchlistAsset = {
	asset_id: number,
	type: "security" | "cryptocurrency",
	name: string,
	symbol: string | null,
	exchange: string | null,
	cik: string | null,
	coingecko_id: string | null,
	price: number | null,
	/** Percent gain keyed by timeframe in minutes; null when the asset has no candles */
	changes: Partial<Record<Timeframe, number | null>> | null,
	sector: string,
	industry: string,
	created: string,
};

export type WatchlistDetail = {
	watchlist: Watchlist,
	assets: WatchlistAsset[],
};

export type WatchlistAssetRef = { cik: string } | { coingecko_id: string };

/** All of the user's lists, or only the ones holding `asset` */
export async function listWatchlists(asset?: WatchlistAssetRef): Promise<Watchlist[]>
{
	return (await http.get<Watchlist[]>("/watchlist", { params: asset })).data;
}

export async function createWatchlist(name: string): Promise<Watchlist>
{
	return (await http.post<Watchlist>("/watchlist", { name })).data;
}

export async function getWatchlist(id: number | string): Promise<WatchlistDetail>
{
	return (await http.get<WatchlistDetail>(`/watchlist/${id}`)).data;
}

export async function renameWatchlist(id: number | string, name: string): Promise<Watchlist>
{
	return (await http.put<Watchlist>(`/watchlist/${id}`, { name })).data;
}

export async function deleteWatchlist(id: number | string): Promise<void>
{
	await http.delete(`/watchlist/${id}`);
}

export async function addToWatchlist(id: number | string, asset: WatchlistAssetRef): Promise<void>
{
	await http.post(`/watchlist/${id}/asset`, asset);
}

export async function removeFromWatchlist(id: number | string, assetId: number): Promise<void>
{
	await http.delete(`/watchlist/${id}/asset/${assetId}`);
}


/* Stock */

/**
* Ticker prefix search. One row per ticker, exact match first.
*/
export async function searchStocks(query: string, limit = 25): Promise<StockSummary[]>
{
	return (await http.get<StockSummary[]>("/stock/search", { params: { q: query, limit } })).data;
}

export async function getStock(cik: string): Promise<{ stock: Stock, earnings: Earnings[] }>
{
	return (await http.get(`/stock/${encodeURIComponent(cik)}`)).data;
}

/**
* Newest `limit` candles, oldest first
*/
export async function getCandles(cik: string, timeframe: Timeframe, limit: number): Promise<Candle[]>
{
	const { data } = await http.get<{ candles: Candle[] }>(
		`/stock/${encodeURIComponent(cik)}/candles`,
		{ params: { timeframe, limit } }
	);

	return data.candles;
}


/* Cryptocurrency */

/**
* Newest `limit` candles of a coin, oldest first (login needed)
*/
export async function getCryptocurrencyCandles(id: string, timeframe: Timeframe, limit: number): Promise<Candle[]>
{
	const { data } = await http.get<{ candles: Candle[] }>(
		`/cryptocurrency/${encodeURIComponent(id)}/candles`,
		{ params: { timeframe, limit } }
	);

	return data.candles;
}

/**
* Database-only search (no login needed)
*/
export async function searchCryptocurrencies(query: string, limit = 25): Promise<Cryptocurrency[]>
{
	return (await http.get<Cryptocurrency[]>("/cryptocurrency/search", { params: { q: query, limit } })).data;
}

/**
* Pulls matching CoinGecko results into the database first (login needed)
*/
export async function searchCryptocurrenciesExternal(
	query: string,
): Promise<{ external_request_made: boolean, cryptocurrencies: Cryptocurrency[] }>
{
	return (await http.post("/cryptocurrency/search", { query })).data;
}

export async function getCryptocurrency(id: string): Promise<Cryptocurrency>
{
	return (await http.get<Cryptocurrency>(`/cryptocurrency/${encodeURIComponent(id)}`)).data;
}
