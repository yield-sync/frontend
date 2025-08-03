<template>
	<div class="text-right">
		<VBtn
			@click="changeCandleInterval('1m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '1m' ? 'flat' : ''"
		>
			1m
		</VBtn>
		<VBtn
			@click="changeCandleInterval('3m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '3m' ? 'flat' : ''"
		>
			3m
		</VBtn>
		<VBtn
			@click="changeCandleInterval('5m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '5m' ? 'flat' : ''"
		>
			5m
		</VBtn>
		<VBtn
			@click="changeCandleInterval('15m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '15m' ? 'flat' : ''"
		>
			15m
		</VBtn>
		<VBtn
			@click="changeCandleInterval('60m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '60m' ? 'flat' : ''"
		>
			1h
		</VBtn>
		<VBtn
			@click="changeCandleInterval('1440m')"
			color="primary"
			density="compact"
			class="mr-1 mb-2"
			rounded=lg
			:variant="selectedCandleInterval == '1440m' ? 'flat' : ''"
		>
			1d
		</VBtn>
	</div>

	<div v-if="!loading" class="px-4 py-4 border border-primary rounded-lg" style="height: 600px;">
		<canvas ref="chartRef"></canvas>
	</div>

	<div v-else class="text-center">Loading..</div>

	<h3 v-if="requestError" class="text-danger">{{ requestError }}</h3>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

	import axios from "axios";
	import {
		Chart,
		TimeScale,
		LinearScale,
		Tooltip,
		Title,
		Legend,
		Filler
	} from "chart.js";
	import { CandlestickController, CandlestickElement } from "chartjs-chart-financial";
	import { onMounted, ref } from "vue";

	import useAppStore from "../../stores/App";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";


	const appStore = useAppStore();
	const stockStore = useStockStore();
	const stockCandleStore = useStockCandleStore();

	const chartInstance = ref(null);
	const loading = ref(true);

	const selectedCandleInterval = ref('5m');
	const barThickness = ref(3);
	const chartRef = ref(null);
	const candles = ref([]);
	const requestError = ref("");
	const symbol = ref(null);


	const props = defineProps({
		cik: [
			String,
		]
	});

	Chart.register(
		TimeScale,
		LinearScale,
		Tooltip,
		Title,
		Legend,
		Filler,
		CandlestickController,
		CandlestickElement
	);


	const changeCandleInterval = async (interval) =>
	{
		selectedCandleInterval.value = interval;

		await getStockCandle();
		setChart();
	};

	const getStockCandle = async () =>
	{
		loading.value = true;

		function convertCandles(data)
		{
			return data.map(({ open, close, high, low, start }) => ({
				x: new Date(start),
				c: Number(close),
				h: Number(high),
				l: Number(low),
				o: Number(open),
			}));
		}

		const authAxios = axios.create({
			baseURL: `${appStore.baseAPIURL}/api`,
			headers: {
				authorization: `Bearer ${localStorage.getItem("authToken")}`,
			},
		});

		try
		{
			symbol.value = stockStore.stock[props.cik].symbol;

			let response;

			switch (selectedCandleInterval.value)
			{
				case '1m':
					barThickness.value = 1
					response = await authAxios.get(`/stock-candle-1m/read/${symbol.value}`);
					break;
				case '3m':
					barThickness.value = 3
					response = await authAxios.get(`/stock-candle-3m/read/${symbol.value}`);
					break;
				case '5m':
					barThickness.value = 5
					response = await authAxios.get(`/stock-candle-5m/read/${symbol.value}`);
					break;
				case '15m':
					barThickness.value = 5
					response = await authAxios.get(`/stock-candle-15m/read/${symbol.value}`);
					break;
				case '60m':
					barThickness.value = 5
					response = await authAxios.get(`/stock-candle-60m/read/${symbol.value}`);
					break;
				case '1440m':
					barThickness.value = 5
					response = await authAxios.get(`/stock-candle-1440m/read/${symbol.value}`);
					break;
				default:
					break;
			}

			const foramttedcandles = convertCandles(response.data.candles);

			candles.value = foramttedcandles;

			stockCandleStore.addStockCandle(selectedCandleInterval.value, props.cik, foramttedcandles);
		}
		catch (error)
		{
			requestError.value = error.response?.data.message || error.message;
		}


		loading.value = false;
	};

	const setChart = () =>
	{
		if (!chartRef.value) return;

		// Destroy existing chart before re-creating it
		if (chartInstance.value)
		{
			chartInstance.value.destroy();
		}

		const ctx = chartRef.value.getContext("2d");

		if (!ctx) return;

		chartInstance.value = new Chart(ctx, {
			type: "candlestick",
			data: {
				datasets: [
					{
						label: symbol.value,
						barThickness: barThickness.value,
						data: candles.value,
						borderColors: {
							up: "#30cc5a",
							down: "#f63538",
							unchanged: "white"
						},
						backgroundColors: {
							up: "#30cc5a",
							down: "#f63538",
							unchanged: "white"
						}
					},
				]
			},
			options: {
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: false,
					},
					tooltip: {
						mode: "nearest",
						intersect: true,
						callbacks: {
							title: (tooltipItems) => {
								// Show date
								const item = tooltipItems[0];
								const date = new Date(item.raw.x);
								// e.g., "Jul 20, 2025, 9:31:00 AM"
								return date.toLocaleString();
							},
							label: () => {
								// Suppress default label
								return '';
							},
							afterBody: (tooltipItems) => {
								const item = tooltipItems[0];
								const { o, h, l, c } = item.raw;
								return [
									`Open: $${o.toFixed(2)}`,
									`High: $${h.toFixed(2)}`,
									`Low: $${l.toFixed(2)}`,
									`Close: $${c.toFixed(2)}`
								];
							}
						}
					},
				},
				scales: {
					x: {
						type: "time",
						ticks: {
							source: "auto",
							maxRotation: 0,
							autoSkip: true
						}
					},
					y: {
						ticks: {
							callback: (value) =>
							{
								return `$${value}`;
							}
						}
					}
				},
			}
		});
	}

	onMounted(async () =>
	{
		loading.value = true;

		if (!stockStore.stock[props.cik])
		{
			requestError.value = "Stock not found.";
			loading.value = false;
			return;
		}

		symbol.value = stockStore.stock[props.cik].symbol;

		await getStockCandle();

		setChart();

		loading.value = false;
	});
</script>
