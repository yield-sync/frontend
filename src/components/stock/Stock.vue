<template>
	<div class="page">
		<div v-if="loading" class="hud-muted py-12 text-center">Loading stock…</div>

		<p v-else-if="!stock" class="hud-alert" role="alert">{{ requestError || "Stock not found." }}</p>

		<template v-else>
			<header class="quote">
				<div class="quote__id">
					<div v-if="stock.symbol" class="quote__ticker hud-ticker">{{ stock.symbol }}</div>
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
						<li v-if="known(stock.sector)">{{ stock.sector }}</li>
						<li v-if="known(stock.industry)">{{ stock.industry }}</li>
						<li v-if="stock.exchange">{{ stock.exchange }}</li>
						<li class="hud-num">CIK {{ stock.cik }}</li>
					</ul>
				</div>

				<div v-if="lastPrice" class="quote__price">
					<div class="quote__last hud-num">{{ money(lastPrice.price) }}</div>
					<div v-if="windowChange !== null" class="quote__change hud-num" :class="windowChange >= 0 ? 'text-up' : 'text-down'">
						{{ windowChange >= 0 ? "+" : "" }}{{ windowChange.toFixed(2) }}%
						<span class="hud-muted">over the {{ chartInterval }} chart</span>
					</div>
					<div class="quote__asof hud-muted">as of {{ lastPrice.at.toLocaleString() }}</div>
				</div>
			</header>

			<div class="main" :class="{ 'main--solo': stats.length === 0 }">
				<section class="hud-panel main__chart">
					<StockChart :cik="stock.cik" @update:candles="onCandles"/>
				</section>

				<aside v-if="stats.length > 0" class="hud-panel stats" aria-label="Key stats">
					<dl>
						<div v-for="row in stats" :key="row.label" class="stats__row">
							<dt>{{ row.label }}</dt>
							<dd :class="{ 'hud-num': row.numeric }">{{ row.value }}</dd>
						</div>
					</dl>
				</aside>
			</div>

			<div v-if="hasEps || hasRevenue" class="pair" :class="{ 'pair--solo': !(hasEps && hasRevenue) }">
				<section v-if="hasEps" class="hud-panel">
					<h2 class="hud-section-title">Earnings per share</h2>
					<p class="hud-section-sub">{{ earningsSubtitle("eps") }}</p>
					<div class="pair__chart">
						<StockChartEarnings :earnings="[...stockEarnings].reverse()"/>
					</div>
				</section>

				<section v-if="hasRevenue" class="hud-panel">
					<h2 class="hud-section-title">Revenue</h2>
					<p class="hud-section-sub">{{ earningsSubtitle("revenue") }}</p>
					<div class="pair__chart">
						<StockChartRevenue :earnings="[...stockEarnings].reverse()"/>
					</div>
				</section>
			</div>

			<div v-if="stock.description || profile.length > 0" class="pair" :class="{ 'pair--solo': !(stock.description && profile.length > 0) }">
				<section v-if="stock.description" class="hud-panel">
					<h2 class="hud-section-title">About</h2>
					<p class="about">{{ stock.description }}</p>
				</section>

				<section v-if="profile.length > 0" class="hud-panel">
					<h2 class="hud-section-title">Company profile</h2>
					<dl class="profile">
						<template v-for="row in profile" :key="row.label">
							<dt>{{ row.label }}</dt>
							<dd :class="{ 'hud-num': row.numeric }">
								<a v-if="row.href" :href="row.href" target="_blank" rel="noopener">{{ row.value }}</a>
								<template v-else>{{ row.value }}</template>
							</dd>
						</template>
					</dl>
				</section>
			</div>
		</template>
	</div>
</template>

<script setup>
	import { computed, onMounted, ref, watch } from "vue";
	import { useRoute } from "vue-router";

	import { errorMessage, getCandles, getStock as apiGetStock } from "@/api";
	import StockChart from "./StockChart.vue";
	import StockChartEarnings from "./StockChartEarnings.vue";
	import StockChartRevenue from "./StockChartRevenue.vue";


	const route = useRoute();

	const props = defineProps({
		cik: [
			String,
			Number,
		]
	});

	const stock = ref(null);
	const stockEarnings = ref([
	]);
	const requestError = ref("");
	const loading = ref(true);

	/** Newest close we have: { price, at } or null */
	const lastPrice = ref(null);

	/** Candles the chart is showing (newest first) and their interval label */
	const chartCandles = ref([
	]);
	const chartInterval = ref("");


	/**
	* A field is shown only when it holds real data. "Other" is the placeholder sector/industry new stocks get.
	*/
	const known = (value) =>
	{
		return value !== null && value !== undefined && value !== "" && value !== "Other";
	};

	const money = (n) =>
	{
		return Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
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
		].filter(Boolean).join(", ");
	};

	const sharesOutstanding = computed(() =>
	{
		const value = Number(stock.value?.latest_facts?.shares_outstanding?.value ?? 0);

		return value > 0 ? value : null;
	});

	/**
	* Change from the oldest open to the newest close of the candles on the chart
	*/
	const windowChange = computed(() =>
	{
		const candles = chartCandles.value;

		if (candles.length < 2) return null;

		const oldest = candles[candles.length - 1].o;
		const latest = candles[0].c;

		if (!(oldest > 0)) return null;

		return (latest / oldest - 1) * 100;
	});

	const hasEps = computed(() =>
	{
		return stockEarnings.value.some((e) =>
		{
			return e.eps_actual !== null || e.eps_estimated !== null;
		});
	});

	const hasRevenue = computed(() =>
	{
		return stockEarnings.value.some((e) =>
		{
			return e.revenue_actual !== null || e.revenue_estimated !== null;
		});
	});

	/**
	* Say only what the chart contains: filings, estimates, or both
	*/
	const earningsSubtitle = (field) =>
	{
		const actual = stockEarnings.value.some((e) =>
		{
			return e[`${field}_actual`] !== null;
		});

		const estimated = stockEarnings.value.some((e) =>
		{
			return e[`${field}_estimated`] !== null;
		});

		if (actual && estimated) return "Reported in SEC filings, against analyst estimates.";

		return actual ? "Reported in SEC filings." : "Analyst estimates.";
	};

	/**
	* Trailing P/E from the latest reported EPS, annualized (x4). Null without a price or positive EPS.
	*/
	const trailingPe = computed(() =>
	{
		if (!lastPrice.value) return null;

		const reported = stockEarnings.value.find((e) =>
		{
			return e.eps_actual !== null && e.eps_actual !== undefined;
		});

		if (!reported) return null;

		const annualEps = Number(reported.eps_actual) * 4;

		if (annualEps <= 0) return null;

		return lastPrice.value.price / annualEps;
	});

	const stats = computed(() =>
	{
		const s = stock.value;

		if (!s) return [
		];

		const rows = [
		];

		if (trailingPe.value !== null)
		{
			rows.push({ label: "Trailing P/E", value: trailingPe.value.toFixed(2), numeric: true });
		}

		if (lastPrice.value && sharesOutstanding.value)
		{
			rows.push({
				label: "Market cap",
				value: compactMoney(lastPrice.value.price * sharesOutstanding.value),
				numeric: true,
			});
		}

		if (sharesOutstanding.value)
		{
			rows.push({ label: "Shares outstanding", value: compact(sharesOutstanding.value), numeric: true });
		}

		for (const [label, fact] of [
			[
				"Total assets",
				s.latest_facts?.assets,
			],
			[
				"Total liabilities",
				s.latest_facts?.liabilities,
			],
		])
		{
			if (fact && fact.value !== null)
			{
				rows.push({ label, value: compactMoney(fact.value), numeric: true });
			}
		}

		if (s.ipo_date)
		{
			rows.push({ label: "IPO date", value: s.ipo_date, numeric: true });
		}

		if (s.full_time_employees > 0)
		{
			rows.push({ label: "Employees", value: s.full_time_employees.toLocaleString(), numeric: true });
		}

		if (s.ceo)
		{
			rows.push({ label: "CEO", value: s.ceo, numeric: false });
		}

		return rows;
	});

	const profile = computed(() =>
	{
		const s = stock.value;

		if (!s) return [
		];

		const rows = [
		];

		const headquarters = formatAddress(s.business_address);

		if (headquarters)
		{
			rows.push({ label: "Headquarters", value: headquarters });
		}

		const mailing = formatAddress(s.mailing_address);

		if (mailing && mailing !== headquarters)
		{
			rows.push({ label: "Mailing address", value: mailing });
		}

		if (s.phone)
		{
			rows.push({ label: "Phone", value: s.phone, numeric: true });
		}

		if (websiteUrl(s.website))
		{
			rows.push({ label: "Website", value: s.website, href: websiteUrl(s.website) });
		}

		const otherTickers = s.tickers.filter((t) =>
		{
			return t.ticker !== s.symbol;
		}).map((t) =>
		{
			return t.ticker;
		}).join(", ");

		if (otherTickers)
		{
			rows.push({ label: "Other tickers", value: otherTickers, numeric: true });
		}

		if (s.sic)
		{
			rows.push({ label: "SIC code", value: s.sic, numeric: true });
		}

		return rows;
	});

	const onCandles = ({ interval, candles }) =>
	{
		chartInterval.value = interval;
		chartCandles.value = candles;
	};

	/**
	* Newest close: the latest minute candle, or the latest daily candle when no minute candles are kept
	*/
	const loadLastPrice = async (cik) =>
	{
		lastPrice.value = null;

		for (const timeframe of [
			1,
			1440,
		])
		{
			try
			{
				const [candle] = await getCandles(cik, timeframe, 1);

				if (candle && Number(candle.close) > 0)
				{
					lastPrice.value = { price: Number(candle.close), at: new Date(candle.end) };

					return;
				}
			}
			catch
			{
				// No price is shown when candles cannot be read
			}
		}
	};

	const getStock = async (cik) =>
	{
		loading.value = true;
		requestError.value = "";
		stock.value = null;
		lastPrice.value = null;
		chartCandles.value = [
		];

		try
		{
			const response = await apiGetStock(String(cik));

			stockEarnings.value = response.earnings;
			stock.value = response.stock;
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to load stock.");
		}

		loading.value = false;

		if (stock.value)
		{
			await loadLastPrice(stock.value.cik);
		}
	};

	onMounted(async () =>
	{
		await getStock(props.cik);
	});

	watch(
		() =>
		{
			return route.params.cik;
		},
		async (newCik) =>
		{
			if (!newCik) return;

			await getStock(newCik);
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

	.quote__asof {
		font-size: 0.75rem;
		margin-top: 6px;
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

	.main--solo {
		grid-template-columns: minmax(0, 1fr);
	}

	.main__chart {
		padding: 20px;
	}

	.stats {
		align-self: start;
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

	.pair--solo {
		grid-template-columns: minmax(0, 1fr);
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
