<template>

	<VRow>
		<VCol cols="12" md="8">
			<VBtn
				v-for="cI in [
					'1m', '3m', '5m', '15m', '1h', '1d',
				]"
				@click="changeCandleInterval(cI)"
				:key="cI"
				color="primary"
				density="compact"
				class="mr-1 mb-2 px-0 py-0"
				rounded="lg"
				:variant="selectedCandleInterval == cI ? 'flat' : ''"
			>
				{{ cI }}
			</VBtn>
		</VCol>

		<VCol cols="12" md="4">
			<VTabs fixed-tabs v-model="chartType" background-color="transparent" class="mt-0">
				<VTab value="line" text="Line"/>

				<VTab value="candle" text="Candle"/>
			</VTabs>
		</VCol>
	</VRow>

	<div class="px-4 py-4 border border-primary rounded-lg" style="height: 500px;">
		<div v-if="loading" class="text-center">Loading Chart..</div>

		<div v-else style="height: 100%;">
			<StockChartCandle v-if="chartType === 'candle'" :candles/>

			<StockChartLine v-if="chartType === 'line'" :candles :selectedCandleInterval/>
		</div>
	</div>

	<h3 v-if="requestError" class="text-danger">{{ requestError }}</h3>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

	import axios from "axios";
	import { onMounted, ref } from "vue";

	import StockChartLine from "./StockChartLine.vue";
	import StockChartCandle from "./StockChartCandle.vue";
	import useAppStore from "../../stores/App";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";


	const emit = defineEmits([
		"update:interval",
	]);

	const appStore = useAppStore();
	const stockStore = useStockStore();
	const stockCandleStore = useStockCandleStore();

	const loading = ref(true);

	const chartType = ref("line");

	const selectedCandleInterval = ref("1m");
	const candles = ref([
	]);
	const requestError = ref("");


	const props = defineProps({
		cik: [
			String,
		]
	});


	const changeCandleInterval = async (interval) =>
	{
		const convertCandles = function (data)
		{
			return data.map(
				({ open, close, high, low, end }) =>
				{
					if (
						open == null ||
						close == null ||
						high == null ||
						low == null
					)
					{
						// mark invalid rows
						return null;
					}

					return {
						x: new Date(end),
						c: Number(close),
						h: Number(high),
						l: Number(low),
						o: Number(open),
					};
				}
			).filter(
				// 🚀 only real candles go into the chart
				(candle) =>
				{
					return candle !== null;
				}
			);
		};

		const getStockCandle = async () =>
		{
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
					delete config.headers.authorization;
				}

				return config;
			});

			try
			{
				const symbol = stockStore.stock[props.cik].symbol;

				let relevantCandleCount;

				let response;

				switch (selectedCandleInterval.value)
				{
					case "1m":
						relevantCandleCount = 360;

						response = await authAxios.get(`/stock-candle-1m/read/${symbol}`);
						break;

					case "3m":
						relevantCandleCount = 120;

						response = await authAxios.get(`/stock-candle-3m/read/${symbol}`);
						break;

					case "5m":
						relevantCandleCount = 160;

						response = await authAxios.get(`/stock-candle-5m/read/${symbol}`);
						break;

					case "15m":
						relevantCandleCount = 160;

						response = await authAxios.get(`/stock-candle-15m/read/${symbol}`);
						break;

					case "1h":
						relevantCandleCount = 300;

						response = await authAxios.get(`/stock-candle-60m/read/${symbol}`);
						break;

					case "1d":
						relevantCandleCount = 365;

						response = await authAxios.get(`/stock-candle-1440m/read/${symbol}`);
						break;

					default:
						break;
				}

				const foramttedcandles = convertCandles(response.data.candles);

				candles.value = foramttedcandles.slice(0, relevantCandleCount);

				stockCandleStore.addStockCandle(selectedCandleInterval.value, props.cik, candles.value);
			}
			catch (error)
			{
				requestError.value = error.response?.data.message || error.message;
			}
		};

		loading.value = true;

		selectedCandleInterval.value = interval;

		emit("update:interval", interval);

		await getStockCandle();

		loading.value = false;
	};

	onMounted(async () =>
	{
		loading.value = true;

		if (!stockStore.stock[props.cik])
		{
			requestError.value = `Stock not found with cik "${props.cik}".`;
			loading.value = false;
			return;
		}

		await changeCandleInterval(selectedCandleInterval.value);

		loading.value = false;
	});
</script>
