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
							<a :href="stock.website" target="_blank" class="text-light" style="text-decoration: none;">
								{{ stock.name }} ({{ stock.symbol }})
							</a>
						</h1>
					</VCol>

					<VCol cols="8">
						<h4 class="text-light">{{ stock.sector }} • {{ stock.industry }}</h4>
					</VCol>

					<VCol cols="4">
						<h3 class="text-right text-light">{{ stock.exchange.toUpperCase() }} - {{ stock.cik }}</h3>
					</VCol>

					<VCol cols="12" lg="2">
						<VRow>
							<VCol cols="12">
								<div class="rounded-lg" :class="computeChange() >= 0 ? 'bg-bull' : 'bg-bear'">
									<h1 class="text-center text-light mx-0 my-0 px-0 py-0">
										{{
											Number(
												stockCandleStore.stockCandle1m?.[stock.cik]?.[
													0
												]?.c ?? stock.price_on_refresh
											).toFixed(2)
										}}
										<span class="text-body-2">{{ Number(computeChange()).toFixed(2) }}%</span>
									</h1>
								</div>
							</VCol>

							<VCol v-if="stock.is_etf == '1'" cols="12" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">ETF</h3>
							</VCol>

							<VCol cols="12" sm="4" md="3" lg="12">
								<h3 class="text-primary">Trailing P/E (TTM)</h3>

								<h3>{{ Number(computeTPE()).toFixed(2) }}</h3>
							</VCol>

							<VCol v-if="stock.share_class_shares_outstanding > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Shares Outstanding</h3>

								<h3>{{ Number(stock.share_class_shares_outstanding).toLocaleString("en-US") }}</h3>
							</VCol>

							<VCol v-if="stock.weighted_shares_outstanding > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Weighted Shares Outstanding</h3>

								<h3>{{ Number(stock.weighted_shares_outstanding).toLocaleString("en-US") }}</h3>
							</VCol>

							<VCol v-if="stock.share_class_shares_outstanding > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Market Cap.</h3>

								<h3>
									{{
										Number(
											Number(
												stockCandleStore.stockCandle1m?.[stock.cik]?.[
													0
												]?.c ?? stock.price_on_refresh
											).toFixed(2) * Number(stock.share_class_shares_outstanding)
										).toLocaleString("en-US")
									}}
								</h3>
							</VCol>

							<VCol v-if="stock.weighted_shares_outstanding > 0" cols="6" sm="4" md="3"
								lg="12">
								<h3 class="text-primary">Weighted Market Cap.</h3>

								<h3>
									{{
										Number(
											Number(
												stockCandleStore.stockCandle1m?.[stock.cik]?.[
													0
												]?.c ?? stock.price_on_refresh
											).toFixed(2) * Number(stock.weighted_shares_outstanding)
										).toLocaleString("en-US")
									}}
								</h3>
							</VCol>
						</VRow>
					</VCol>

					<VCol cols="12" lg="10">
						<StockChart :cik="stock.cik" @update:interval="selectedInterval = $event"/>
					</VCol>

					<VCol v-if="stockEarnings.length > 0" cols="12">
						<h3 class="text-primary">Earnings</h3>

						<VRow>
							<VCol v-for="s in stockEarnings" cols="12" sm="6" md="6"
								lg="4" xl="3" class="mt-3">
								<VCard color="secondary" rounded="xl">
									<VCardTitle>
										{{ new Date(s.report_date).toLocaleDateString() }}
									</VCardTitle>

									<VCardText>
										<p>Expected EPS: {{ Number(s.eps_estimated).toLocaleString("en-US") }}</p>

										<p>Actual EPS: {{ Number(s.eps_actual).toLocaleString("en-US") }}</p>

										<p>Expected Revenue: {{ Number(s.revenue_estimated).toLocaleString("en-US") }}</p>

										<p>Actual Revenue: {{ Number(s.revenue_actual).toLocaleString("en-US") }}</p>
									</VCardText>
								</VCard>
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

								<p class="mb-3">
									{{ stock.address }}
									{{ stock.city }},
									{{ stock.state }}
									{{ stock.zip }}
									{{ stock.country }}
								</p>

								<h3 class="text-primary">Full Time Employee</h3>

								<p class="mb-3">{{ stock.full_time_employees }}</p>

								<h3 class="text-primary">CEO</h3>

								<p class="mb-3">{{ stock.ceo }}</p>

								<h3>IPO Date</h3>

								<p class="mb-3">{{ stock.ipo_date }}</p>
							</VCol>

							<VCol cols="12" md="8" lg="9">
								<h3 class="text-primary">Description</h3>

								<p>{{ stock.description }}</p>
							</VCol>
						</VRow>
					</VCol>

					<VCol cols="4" sm="4" md="3">
						<h3 class="text-primary">Refreshed</h3>

						<h3 v-if="stock.refreshed" class="text-success">✅</h3>

						<h3 v-else class="text-light">❌</h3>
					</VCol>

					<VCol cols="4" sm="4" md="3">
						<h3 class="text-primary">Refreshed On</h3>

						<h3>{{ new Date(stock.refreshed_on).toLocaleString() }}</h3>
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
	import axios from "axios";
	import {
		ref, onMounted, watch 
	} from "vue";
	import { useRoute } from "vue-router";

	import StockChart from "./StockChart.vue";

	import useAppStore from "../../stores/App";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";


	const route = useRoute();
	const appStore = useAppStore();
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
	const stockEarnings = ref();
	const requestError = ref("");
	const loading = ref(true);

	const selectedInterval = ref("");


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
				return "N/A";
		}

		if (candlesArray in stockCandleStore)
		{
			if (
				stock.value.cik in stockCandleStore[candlesArray] &&
				stockCandleStore[candlesArray][stock.value.cik].length > 0
			)
			{
				const candlesCount = stockCandleStore[candlesArray][stock.value.cik].length - 0;

				const oldest = stockCandleStore[candlesArray][stock.value.cik][candlesCount - 1].o;
				const latest = stockCandleStore[candlesArray][stock.value.cik][0].c;

				return Number((latest / oldest - 1) * 100);
			}
		}

		return Number(0);
	};

	const computeTPE = () =>
	{
		/**
		* @developer Notes
		* TTM = Trailing Twelve Months
		* P/E = Price to Earnings Ratio
		* TPE = Trailing P/E Ratio
		*
		* If there are less than 4 earnings reports, we will use the latest report's EPS and multiply it by 4 to
		* estimate the TTM EPS.
		*/
		let totalEarningsPerShare = 0;

		if (stockEarnings.value.length > 0)
		{
			for (let i = 0; i < 4; i++)
			{
				if (stockEarnings.value[i])
				{
					totalEarningsPerShare += Number(stockEarnings.value[i].eps_actual);
				}
				else
				{
					totalEarningsPerShare += Number(stockEarnings.value[0].eps_actual);
				}
			}
		}

		if (totalEarningsPerShare > 0)
		{
			return Number(
				Number(
					stockCandleStore.stockCandle1m?.[stock.value.cik]?.[0]?.c ?? stock.value.price_on_refresh
				).toFixed(2) / (stockEarnings.value[0].eps_actual * 4)
			).toFixed(2);
		}

		return 0;
	};

	const getStock = async () =>
	{
		loading.value = true;

		const authAxios = axios.create({
			baseURL: `${appStore.baseAPIURL}/api`,
		});

		authAxios.interceptors.request.use((config) => 
		{
			const token = localStorage.getItem("authToken");

			if (token)
			{
				config.headers.authorization = `Bearer ${token}`;
			}
			else
			{
				delete config.headers.authorization; // just in case
			}

			return config;
		});

		try
		{
			const response = await authAxios.get(`/stock/read/${cik.value}`);

			stockEarnings.value = response.data.stockEarnings;

			stockStore.addStock(cik.value, response.data.stock);

			stock.value = stockStore.stock[cik.value];

			stock.value.refreshed = response.data.refreshed;

		}
		catch (error)
		{
			requestError.value = error.response?.data.message || error.message;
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
		async (newIsin) =>
		{
			cik.value = newIsin;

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
