<template>
	<div class="page">
		<div v-if="loading" class="hud-muted py-12 text-center">Loading stock…</div>

		<p v-else-if="!stock" class="hud-alert" role="alert">{{ requestError || "Stock not found." }}</p>

		<template v-else>
			<header class="quote">
				<div class="quote__id">
					<div class="quote__ticker hud-ticker">{{ stock.symbol ?? "No ticker" }}</div>
					<h1 class="quote__name">
						<a
							v-if="websiteUrl(stock.website)"
							:href="websiteUrl(stock.website)"
							target="_blank"
							rel="noopener"
						>{{ stock.name }}</a>
						<template v-else>{{ stock.name }}</template>
					</h1>
					<ul class="quote__facts hud-muted">
						<li>{{ stock.sector }}</li>
						<li>{{ stock.industry }}</li>
						<li v-if="stock.exchange">{{ stock.exchange }}</li>
						<li class="hud-num">CIK {{ stock.cik }}</li>
					</ul>
				</div>

				<div class="quote__price">
					<div class="quote__last hud-num">${{ currentPrice().toFixed(2) }}</div>
					<div class="quote__change hud-num" :class="computeChange() >= 0 ? 'text-up' : 'text-down'">
						{{ computeChange() >= 0 ? "+" : "" }}{{ Number(computeChange()).toFixed(2) }}%
						<span class="hud-muted">over {{ selectedInterval || "1m" }} window</span>
					</div>
				</div>
			</header>

			<div class="main">
				<section class="hud-panel main__chart">
					<StockChart :cik="stock.cik" @update:interval="selectedInterval = $event"/>
				</section>

				<aside class="hud-panel stats" aria-label="Key stats">
					<dl>
						<div class="stats__row">
							<dt>Trailing P/E</dt>
							<dd class="hud-num">{{ Number(computeTPE()) > 0 ? computeTPE() : "—" }}</dd>
						</div>
						<div class="stats__row">
							<dt>Market cap</dt>
							<dd class="hud-num">{{ sharesOutstanding() > 0 ? compactMoney(currentPrice() * sharesOutstanding()) : "—" }}</dd>
						</div>
						<div class="stats__row">
							<dt>Shares outstanding</dt>
							<dd class="hud-num">{{ sharesOutstanding() > 0 ? compact(sharesOutstanding()) : "—" }}</dd>
						</div>
						<div class="stats__row">
							<dt>IPO date</dt>
							<dd class="hud-num">{{ stock.ipo_date ?? "—" }}</dd>
						</div>
						<div class="stats__row">
							<dt>Employees</dt>
							<dd class="hud-num">{{ stock.full_time_employees > 0 ? stock.full_time_employees.toLocaleString() : "—" }}</dd>
						</div>
						<div class="stats__row">
							<dt>CEO</dt>
							<dd>{{ stock.ceo ?? "—" }}</dd>
						</div>
					</dl>
				</aside>
			</div>

			<div v-if="stockEarnings.length > 0" class="pair">
				<section class="hud-panel">
					<h2 class="hud-section-title">Earnings per share</h2>
					<p class="hud-section-sub">Reported in SEC filings, against analyst estimates.</p>
					<div class="pair__chart">
						<StockChartEarnings :earnings="[...stockEarnings].reverse()"/>
					</div>
				</section>

				<section class="hud-panel">
					<h2 class="hud-section-title">Revenue</h2>
					<p class="hud-section-sub">Reported in SEC filings, against analyst estimates.</p>
					<div class="pair__chart">
						<StockChartRevenue :earnings="[...stockEarnings].reverse()"/>
					</div>
				</section>
			</div>

			<p v-else class="hud-muted mt-8">No earnings reported yet.</p>

			<div class="pair">
				<section class="hud-panel">
					<h2 class="hud-section-title">About</h2>
					<p class="about">{{ stock.description || "No description available." }}</p>
				</section>

				<section class="hud-panel">
					<h2 class="hud-section-title">Company profile</h2>
					<dl class="profile">
						<dt>Headquarters</dt>
						<dd>{{ formatAddress(stock.business_address) || "—" }}</dd>
						<dt>Phone</dt>
						<dd class="hud-num">{{ stock.phone ?? "—" }}</dd>
						<dt>Website</dt>
						<dd>
							<a v-if="websiteUrl(stock.website)" :href="websiteUrl(stock.website)" target="_blank" rel="noopener">
								{{ stock.website }}
							</a>
							<template v-else>—</template>
						</dd>
						<dt>Other tickers</dt>
						<dd class="hud-num">
							{{
								stock.tickers.filter((t) => t.ticker !== stock.symbol).map((t) => t.ticker).join(", ") || "—"
							}}
						</dd>
						<dt>Profile updated</dt>
						<dd class="hud-num">{{ new Date(stock.updated_at).toLocaleString() }}</dd>
					</dl>
				</section>
			</div>
		</template>
	</div>
</template>

<script setup>
	import {
		ref, onMounted, watch
	} from "vue";
	import { useRoute } from "vue-router";

	import { errorMessage, getStock as apiGetStock } from "@/api";
	import StockChart from "./StockChart.vue";
	import StockChartEarnings from "./StockChartEarnings.vue";
	import StockChartRevenue from "./StockChartRevenue.vue";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";


	const route = useRoute();
	const stockStore = useStockStore();
	const stockCandleStore = useStockCandleStore();

	const props = defineProps({
		cik: [
			String,
			Number,
		]
	});

	const cik = ref(props.cik);
	const stock = ref();
	const stockEarnings = ref([
	]);
	const requestError = ref("");
	const loading = ref(true);
	const selectedInterval = ref("");


	/**
	* Latest 1m close if candles are loaded, otherwise the price from the last profile refresh
	*/
	const currentPrice = () =>
	{
		return Number(stockCandleStore.stockCandle1m?.[stock.value.cik]?.[0]?.c ?? stock.value.price_on_refresh);
	};

	const sharesOutstanding = () =>
	{
		return Number(stock.value?.latest_facts?.shares_outstanding?.value ?? 0);
	};

	const compact = (n) =>
	{
		return Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
	};

	const compactMoney = (n) =>
	{
		return Intl.NumberFormat("en-US", {
			notation: "compact",
			style: "currency",
			currency: "USD",
			maximumFractionDigits: 2,
		}).format(n);
	};

	const websiteUrl = (website) =>
	{
		if (!website) return null;

		return /^https?:\/\//i.test(website) ? website : `https://${website}`;
	};

	const formatAddress = (address) =>
	{
		if (!address) return "";

		const cityLine = [
			address.city,
			[
				address.state,
				address.zip,
			].filter(Boolean).join(" "),
		].filter(Boolean).join(", ");

		return [
			address.street1,
			address.street2,
			cityLine,
			address.country,
		].filter(Boolean).join(" ");
	};

	const computeChange = () =>
	{
		let candlesArray;

		switch (selectedInterval.value)
		{
			case "1m":
				candlesArray = "stockCandle1m";
				break;
			case "3m":
				candlesArray = "stockCandle3m";
				break;
			case "5m":
				candlesArray = "stockCandle5m";
				break;
			case "15m":
				candlesArray = "stockCandle15m";
				break;
			case "1h":
				candlesArray = "stockCandle1h";
				break;
			case "1d":
				candlesArray = "stockCandle1d";
				break;
			default:
				return 0;
		}

		// Candles are stored newest first
		const candles = stockCandleStore[candlesArray]?.[stock.value.cik];

		if (candles && candles.length > 0)
		{
			const oldest = candles[candles.length - 1].o;
			const latest = candles[0].c;

			return Number((latest / oldest - 1) * 100);
		}

		return 0;
	};

	const computeTPE = () =>
	{
		/**
		* @developer Notes
		* TTM = Trailing Twelve Months
		* P/E = Price to Earnings Ratio
		* TPE = Trailing P/E Ratio
		*
		* Uses the latest reported (actual) EPS annualized (x4). Rows with only an estimate are skipped.
		*/
		const reported = (stockEarnings.value ?? []).filter((e) =>
		{
			return e.eps_actual !== null && e.eps_actual !== undefined;
		});

		if (reported.length === 0) return 0;

		const annualEps = Number(reported[0].eps_actual) * 4;

		if (annualEps <= 0) return 0;

		return Number(currentPrice() / annualEps).toFixed(2);
	};

	const getStock = async () =>
	{
		loading.value = true;

		try
		{
			const response = await apiGetStock(String(cik.value));

			stockEarnings.value = response.earnings;

			// Keyed by the stored CIK (unpadded) so the chart finds it whatever form the URL used
			stockStore.addStock(response.stock.cik, response.stock);

			stock.value = stockStore.stock[response.stock.cik];
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to load stock.");
		}

		loading.value = false;
	};

	onMounted(async () =>
	{
		requestError.value = null;
		stock.value = null;

		await getStock();
	});

	// 🔁 Watch route change
	watch(
		() =>
		{
			return route.params.cik;
		},
		async (newCik) =>
		{
			if (!newCik) return;

			cik.value = newCik;
			requestError.value = null;
			stock.value = null;

			await getStock();
		}
	);
</script>

<style scoped lang="scss">
	.page {
		max-width: 1240px;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.quote {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 24px;
		flex-wrap: wrap;
		margin-bottom: 28px;
	}

	.quote__ticker {
		font-size: 3.5rem;
		line-height: 1;
		text-shadow: 0 0 24px rgba($sonar, 0.35);
	}

	.quote__name {
		font-size: 1.5rem;
		font-weight: 500;
		margin: 8px 0 10px;

		a {
			color: $foam;
			text-decoration: none;

			&:hover {
				color: $lavender;
			}
		}
	}

	.quote__facts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.8125rem;

		li {
			border: 1px solid $grid;
			padding: 2px 8px;
		}
	}

	.quote__price {
		text-align: right;
	}

	.quote__last {
		font-family: $font-display;
		font-weight: 600;
		font-size: 2.75rem;
		line-height: 1;
	}

	.quote__change {
		font-weight: 500;
		margin-top: 8px;

		.hud-muted {
			font-weight: 400;
			margin-left: 6px;
		}
	}

	.main {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 280px;
		gap: 20px;
	}

	.main__chart {
		padding: 20px;
	}

	.stats {
		padding: 8px 20px;

		dl {
			margin: 0;
		}
	}

	.stats__row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		padding: 14px 0;

		& + & {
			border-top: 1px solid $grid;
		}

		dt {
			color: $fog;
			font-size: 0.875rem;
		}

		dd {
			margin: 0;
			font-weight: 500;
			text-align: right;
		}
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
		margin-top: 20px;
	}

	.pair__chart {
		height: 220px;
	}

	.about {
		color: $foam;
		max-width: 68ch;
		margin: 12px 0 0;
	}

	.profile {
		display: grid;
		grid-template-columns: 140px 1fr;
		gap: 10px 16px;
		margin: 16px 0 0;
		font-size: 0.9375rem;

		dt {
			color: $fog;
		}

		dd {
			margin: 0;
			overflow-wrap: anywhere;
		}
	}

	@media (max-width: 960px) {
		.main,
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}

		.quote__price {
			text-align: left;
		}
	}
</style>
