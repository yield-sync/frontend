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
					<WatchButton :asset="{ cik: stock.cik }"/>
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
						<StockChartQuarterly :earnings="earningsOldestFirst" field="eps"/>
					</div>
				</section>

				<section v-if="hasRevenue" class="hud-panel">
					<h2 class="hud-section-title">Revenue</h2>
					<p class="hud-section-sub">{{ earningsSubtitle("revenue") }}</p>
					<div class="pair__chart">
						<StockChartQuarterly :earnings="earningsOldestFirst" field="revenue"/>
					</div>
				</section>
			</div>

			<section v-if="hasEps || hasRevenue || hasNetIncome || hasCashFlow" class="hud-panel results">
				<h2 class="hud-section-title">Quarterly results</h2>
				<p class="hud-section-sub">
					Basic EPS, revenue, net income and operating cash flow for each quarter, from SEC filings. A fourth quarter is the annual report minus
					the first three.
				</p>

				<div class="table-wrap">
					<table class="hud-table">
						<thead>
							<tr>
								<th>Quarter ending</th>
								<th v-if="hasEps" class="num">EPS</th>
								<th v-if="hasEpsEstimate" class="num">EPS est.</th>
								<th v-if="hasRevenue" class="num">Revenue</th>
								<th v-if="hasRevenueEstimate" class="num">Revenue est.</th>
								<th v-if="hasRevenue" class="num">Change vs. a year earlier</th>
								<th v-if="hasNetIncome" class="num">Net income</th>
								<th v-if="hasCashFlow" class="num">Operating cash flow</th>
								<th>SEC report</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="(e, i) in stockEarnings" :key="e.report_date">
								<td class="hud-num">{{ longDate(e.report_date) }}</td>
								<td v-if="hasEps" class="num hud-num">{{ e.eps_actual === null ? "" : money(e.eps_actual) }}</td>
								<td v-if="hasEpsEstimate" class="num hud-num hud-muted">
									{{ e.eps_estimated === null ? "" : money(e.eps_estimated) }}
								</td>
								<td v-if="hasRevenue" class="num hud-num">
									{{ e.revenue_actual === null ? "" : compactMoney(e.revenue_actual) }}
								</td>
								<td v-if="hasRevenueEstimate" class="num hud-num hud-muted">
									{{ e.revenue_estimated === null ? "" : compactMoney(e.revenue_estimated) }}
								</td>
								<td v-if="hasRevenue" class="num hud-num" :class="changeClass(revenueYearOverYear(i))">
									{{ revenueYearOverYear(i) === null ? "" : signedPercent(revenueYearOverYear(i)) }}
								</td>
								<td v-if="hasNetIncome" class="num hud-num" :class="{ 'text-down': e.net_income_actual < 0 }">
									{{ e.net_income_actual == null ? "" : compactMoney(e.net_income_actual) }}
								</td>
								<td v-if="hasCashFlow" class="num hud-num" :class="{ 'text-down': e.operating_cash_flow_actual < 0 }">
									{{ e.operating_cash_flow_actual == null ? "" : compactMoney(e.operating_cash_flow_actual) }}
								</td>
								<td>
									<v-btn
										v-if="e.accession_number"
										:href="filingUrl(e.accession_number)"
										target="_blank"
										rel="noopener"
										size="small"
										variant="outlined"
										color="primary"
										:aria-label="`View SEC report for the quarter ending ${longDate(e.report_date)}`"
									>
										View
									</v-btn>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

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
								<a
									v-if="row.href"
									:href="row.href"
									:target="row.href.startsWith('http') ? '_blank' : undefined"
									rel="noopener"
								>{{ row.value }}</a>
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
	import WatchButton from "@/components/watchlist/WatchButton.vue";
	import StockChart from "./StockChart.vue";
	import StockChartQuarterly from "./StockChartQuarterly.vue";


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

	const longDate = (date) =>
	{
		return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
	};

	const signedPercent = (n) =>
	{
		return `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`;
	};

	const changeClass = (n) =>
	{
		if (n === null) return "";

		return n >= 0 ? "text-up" : "text-down";
	};

	/** The filing's folder on EDGAR */
	const filingUrl = (accessionNumber) =>
	{
		return `https://www.sec.gov/Archives/edgar/data/${stock.value.cik}/${accessionNumber.replaceAll("-", "")}/`;
	};

	/**
	* Phone numbers are stored as digits only. US numbers (10 digits, or 11 starting with 1) become (408) 996-1010;
	* anything else is shown as stored, since its country format is unknown.
	*/
	const formatPhone = (phone) =>
	{
		const digits = String(phone).replace(/\D/g, "");
		const us = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

		if (us.length !== 10) return phone;

		return `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`;
	};

	/** tel: link; US numbers get +1 so they dial from anywhere */
	const phoneUrl = (phone) =>
	{
		const digits = String(phone).replace(/\D/g, "");

		return digits.length === 10 ? `tel:+1${digits}` : `tel:+${digits}`;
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

	const hasField = (field) =>
	{
		return stockEarnings.value.some((e) =>
		{
			return e[field] !== null && e[field] !== undefined;
		});
	};

	const hasEps = computed(() => hasField("eps_actual") || hasField("eps_estimated"));
	const hasRevenue = computed(() => hasField("revenue_actual") || hasField("revenue_estimated"));
	const hasNetIncome = computed(() => hasField("net_income_actual"));
	const hasCashFlow = computed(() => hasField("operating_cash_flow_actual"));
	const hasEpsEstimate = computed(() => hasField("eps_estimated"));
	const hasRevenueEstimate = computed(() => hasField("revenue_estimated"));

	const earningsOldestFirst = computed(() => [...stockEarnings.value].reverse());

	/**
	* Sum of the four newest reported quarters, or null unless there are four consecutive ones (each about three months
	* after the next), so a gap never passes for a trailing twelve months
	*/
	const trailingTwelveMonths = (field) =>
	{
		const reported = stockEarnings.value.filter((e) =>
		{
			return e[field] !== null && e[field] !== undefined;
		}).slice(0, 4);

		if (reported.length < 4) return null;

		for (let i = 1; i < reported.length; i++)
		{
			const days = (new Date(reported[i - 1].report_date) - new Date(reported[i].report_date)) / 86_400_000;

			if (days < 70 || days > 110) return null;
		}

		return reported.reduce((sum, e) => sum + Number(e[field]), 0);
	};

	const epsTtm = computed(() => trailingTwelveMonths("eps_actual"));
	const revenueTtm = computed(() => trailingTwelveMonths("revenue_actual"));
	const netIncomeTtm = computed(() => trailingTwelveMonths("net_income_actual"));
	const cashFlowTtm = computed(() => trailingTwelveMonths("operating_cash_flow_actual"));

	/**
	* Revenue change against the same quarter a year earlier (four rows down, if that row is about a year older)
	*/
	const revenueYearOverYear = (index) =>
	{
		const current = stockEarnings.value[index];
		const yearEarlier = stockEarnings.value[index + 4];

		if (!yearEarlier || current.revenue_actual === null || !(Number(yearEarlier.revenue_actual) > 0)) return null;

		const days = (new Date(current.report_date) - new Date(yearEarlier.report_date)) / 86_400_000;

		if (days < 340 || days > 390) return null;

		return (Number(current.revenue_actual) / Number(yearEarlier.revenue_actual) - 1) * 100;
	};

	const marketCap = computed(() =>
	{
		if (!lastPrice.value || !sharesOutstanding.value) return null;

		return lastPrice.value.price * sharesOutstanding.value;
	});

	/**
	* Assets minus liabilities, only when both come from the same balance sheet date
	*/
	const bookValue = computed(() =>
	{
		const facts = stock.value?.latest_facts;

		if (!facts?.assets || !facts?.liabilities) return null;

		if (facts.assets.period_end !== facts.liabilities.period_end) return null;

		return Number(facts.assets.value) - Number(facts.liabilities.value);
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

	const stats = computed(() =>
	{
		const s = stock.value;

		if (!s) return [
		];

		const rows = [
		];

		if (marketCap.value)
		{
			rows.push({ label: "Market cap", value: compactMoney(marketCap.value), numeric: true });
		}

		if (lastPrice.value && epsTtm.value > 0)
		{
			rows.push({ label: "P/E (TTM)", value: (lastPrice.value.price / epsTtm.value).toFixed(2), numeric: true });
		}

		if (epsTtm.value !== null)
		{
			rows.push({ label: "EPS (TTM)", value: money(epsTtm.value), numeric: true });
		}

		if (revenueTtm.value !== null)
		{
			rows.push({ label: "Revenue (TTM)", value: compactMoney(revenueTtm.value), numeric: true });
		}

		if (netIncomeTtm.value !== null)
		{
			rows.push({ label: "Net income (TTM)", value: compactMoney(netIncomeTtm.value), numeric: true });
		}

		if (cashFlowTtm.value !== null)
		{
			rows.push({ label: "Operating cash flow (TTM)", value: compactMoney(cashFlowTtm.value), numeric: true });
		}

		if (marketCap.value && revenueTtm.value > 0)
		{
			rows.push({ label: "Price / sales", value: (marketCap.value / revenueTtm.value).toFixed(2), numeric: true });
		}

		if (sharesOutstanding.value)
		{
			rows.push({ label: "Shares outstanding", value: compact(sharesOutstanding.value), numeric: true });
		}

		const facts = s.latest_facts ?? {};

		if (facts.assets)
		{
			rows.push({ label: "Total assets", value: compactMoney(facts.assets.value), numeric: true });
		}

		if (facts.liabilities)
		{
			rows.push({ label: "Total liabilities", value: compactMoney(facts.liabilities.value), numeric: true });
		}

		if (bookValue.value !== null)
		{
			rows.push({ label: "Book value", value: compactMoney(bookValue.value), numeric: true });

			if (marketCap.value && bookValue.value > 0)
			{
				rows.push({ label: "Price / book", value: (marketCap.value / bookValue.value).toFixed(2), numeric: true });
			}
		}

		if (facts.assets || facts.liabilities)
		{
			rows.push({
				label: "Balance sheet as of",
				value: longDate((facts.assets ?? facts.liabilities).period_end),
				numeric: true,
			});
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
			rows.push({ label: "Phone", value: formatPhone(s.phone), href: phoneUrl(s.phone), numeric: true });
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
		max-width: $page-width;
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
		align-self: start;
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

	.results {
		margin-top: 20px;
	}

	.table-wrap {
		overflow-x: auto;
		margin-top: 12px;
	}

	.num {
		text-align: right;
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
