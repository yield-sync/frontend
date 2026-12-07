<template>
	<VContainer>
		<VCard
			v-if="!loading"
			color="dark-light"
			class="mx-auto"
			rounded="xl"
			elevation="0"
		>
			<VCardText>
				<VRow v-if="stock">
					<VCol cols="12" class="pb-0">
						<h1>
							<a
								:href="websiteUrl(stock.website) ?? undefined"
								target="_blank"
								rel="noopener"
								class="text-light"
								style="text-decoration: none;"
							>
								{{ stock.name }}<span v-if="stock.symbol"> ({{ stock.symbol }})</span>
							</a>
						</h1>
					</VCol>

					<VCol cols="8">
						<h4 class="text-light">{{ stock.sector }} • {{ stock.industry }}</h4>
					</VCol>

					<VCol cols="4">
						<h3 class="text-right text-light">
							{{ stock.exchange ? `${stock.exchange.toUpperCase()} - ` : "" }}{{ stock.cik }}
						</h3>
					</VCol>

					<VCol cols="12" lg="2">
						<VRow>
							<VCol cols="12">
								<div class="rounded-lg" :class="computeChange() >= 0 ? 'bg-bull' : 'bg-bear'">
									<h1 class="text-center text-light mx-0 my-0 px-0 py-0">
										{{ currentPrice().toFixed(2) }}
										<span class="text-body-2">{{ Number(computeChange()).toFixed(2) }}%</span>
									</h1>
								</div>
							</VCol>



							<VCol cols="12" sm="4" md="3" lg="12">
								<h3 class="text-primary">Trailing P/E (TTM)</h3>

								<h3>{{ Number(computeTPE()).toFixed(2) }}</h3>
							</VCol>

							<VCol v-if="sharesOutstanding() > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Shares Outstanding</h3>
								<h3>{{ sharesOutstanding().toLocaleString("en-US") }}</h3>
							</VCol>
							<VCol v-if="sharesOutstanding() > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Market Cap.</h3>
								<h3>
									{{
										Math.round(Number(currentPrice().toFixed(2)) * sharesOutstanding())
											.toLocaleString("en-US")
									}}
								</h3>
							</VCol>
						</VRow>
					</VCol>

					<VCol cols="12" lg="10">
						<StockChart :cik="stock.cik" @update:interval="selectedInterval = $event"/>
					</VCol>

					<VCol v-if="stockEarnings.length > 0" cols="12">
						<VRow>
							<VCol cols="12" sm=6>
								<div class="px-4 py-4 border border-primary rounded-lg">
									<h2 class="mb-4 text-center text-primary">Earnings</h2>

									<div style="height: 200px;">
										<StockChartEarnings :earnings="stockEarnings" />
									</div>
								</div>
							</VCol>

							<VCol cols="12" sm=6>
								<div class="px-4 py-4 border border-primary rounded-lg">
									<h2 class="mb-4 text-center text-primary">Revenue</h2>

									<div style="height: 200px;">
										<StockChartRevenue :earnings="stockEarnings" />
									</div>
								</div>
							</VCol>
						</VRow>
					</VCol>

					<VCol v-else cols="12">
						<h3 class="text-primary">No stock earnings available yet..</h3>
					</VCol>

					<VCol cols="12">
						<VRow>
							<VCol cols="12" md="4" lg="3">
								<h3 class="text-primary">Address</h3>

								<p class="mb-3">{{ formatAddress(stock.business_address) || "—" }}</p>

								<h3 class="text-primary">Full Time Employee</h3>

								<p class="mb-3">{{ stock.full_time_employees }}</p>

								<h3 class="text-primary">CEO</h3>

								<p class="mb-3">{{ stock.ceo ?? "—" }}</p>

								<h3>IPO Date</h3>

								<p class="mb-3">{{ stock.ipo_date ?? "—" }}</p>
							</VCol>

							<VCol cols="12" md="8" lg="9">
								<h3 class="text-primary">Description</h3>

								<p>{{ stock.description }}</p>
							</VCol>
						</VRow>
					</VCol>

					<VCol cols="4" sm="4" md="3">
						<h3 class="text-primary">Updated On</h3>
						<h3>{{ new Date(stock.updated_at).toLocaleString() }}</h3>
					</VCol>

					<VCol cols="4" sm="4" md="3">
						<h3 class="text-primary">Price On Refresh</h3>

						<h3 class="text-light">{{ Number(stock.price_on_refresh) }}</h3>
					</VCol>
				</VRow>

				<div v-else>
					<h2 class="text-center text-danger">{{ requestError }}</h2>
				</div>
			</VCardText>
		</VCard>

		<div v-else>
			<h2 class="text-center text-warning">Loading..</h2>
		</div>
	</VContainer>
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

<style lang="css">
	.search-result-row {
		cursor: pointer;
		transition: background-color 0.2s ease;
		padding: 8px;
		border-radius: 8px;
	}

	.search-result-row:hover {
		background-color: rgba(255, 255, 255, 0.1); /* subtle hover effect */
	}
</style>
