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
						<h1>{{ stock.name }} ({{ stock.symbol }})</h1>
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
								<div class="rounded-lg bg-green">
									<h1 class="text-center text-light mx-0 my-0 px-0 py-0">
										{{
											Number(
												stockCandle1mStore.stockCandle1m?.[stock.cik]?.[
													0
												]?.c ?? stock.price_on_refresh
											).toFixed(2)
										}}
									</h1>
								</div>
							</VCol>

							<VCol cols="6" sm="4" md="3" lg="12">
								<h3 class="text-Primary">Website</h3>

								<a :href="stock.website" target="_blank" style="text-decoration: none;">
									<span class="text-light">
										{{ stock.website }}
									</span>
								</a>
							</VCol>

							<VCol cols="6" sm="4" md="3" lg="12">
								<h3>Address</h3>

								<p>
									{{ stock.address }}
									{{ stock.city }},
									{{ stock.state }}
									{{ stock.zip }}
									{{ stock.country }}
								</p>
							</VCol>

							<VCol cols="6" sm="4" md="3" lg="12">
								<h3 class="text-Primary">Full Tile Employee</h3>

								<p>{{ stock.full_time_employees }}</p>
							</VCol>

							<VCol cols="6" sm="4" md="3" lg="12">
								<h3 class="text-Primary">CEO</h3>

								<p>{{ stock.ceo }}</p>
							</VCol>

							<VCol cols="6" sm="4" md="3" lg="12">
								<h3>IPO Date</h3>

								<p>{{ stock.ipo_date }}</p>
							</VCol>

							<VCol cols="4" sm="4" md="3" lg="12">
								<h3 class="text-Primary">Refreshed</h3>

								<h3 v-if="stock.refreshed" class="text-success">Refreshed</h3>

								<h3 v-else class="text-light">Not Refreshed</h3>
							</VCol>
						</VRow>
					</VCol>

					<VCol cols="12" lg="10">
						<StockChart :cik="stock.cik" />
					</VCol>

					<VCol cols="12">
						<h3 class="text-Primary">Description</h3>

						<p>{{ stock.description }}</p>
					</VCol>

					<VCol cols="12">
						<h3 class="text-Primary">Price On Refresh</h3>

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
	import { ref, onMounted, watch } from "vue";
	import { useRoute } from "vue-router";

	import StockChart from "./StockChart.vue";

	import useAppStore from "../../stores/App";
	import useStockStore from "../../stores/Stock";
	import useStockCandle1mStore from "../../stores/StockCandle1m";


	const route = useRoute();
	const appStore = useAppStore();
	const stockStore = useStockStore();
	const stockCandle1mStore = useStockCandle1mStore();

	const props = defineProps({
		cik: [
			String,
			Number,
		]
	});

	const cik = ref(props.cik);
	const stock = ref();
	const requestError = ref("");
	const loading = ref(true);


	const getStock = async () =>
	{
		loading.value = true;

		const authAxios = axios.create({
			baseURL: `${appStore.baseAPIURL}/api`,
			headers: {
				authorization: `Bearer ${localStorage.getItem("authToken")}`,
			},
		});

		try
		{
			const response = await authAxios.get(`/stock/read/${cik.value}`);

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
