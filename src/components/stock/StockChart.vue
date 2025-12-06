<template>
	<div class="text-right">
		<VBtn
			v-for="cI in [
				'1m', '3m', '5m', '15m', '1h', '1d',
			]"
			:key="cI"
			@click="changeCandleInterval(cI)"
			color="primary"
			density="compact"
			class="mr-1 mb-2 px-0 py-0"
			rounded="lg"
			:variant="selectedCandleInterval == cI ? 'flat' : ''"
		>
			{{ cI }}
		</VBtn>
	</div>

	<div v-if="loading" class="text-center">Loading..</div>

	<div
		v-else
		class="px-4 py-4 border border-primary rounded-lg"
		style="height: 600px"
	>
		<canvas ref="chartRef"></canvas>
	</div>

	<h3 v-if="requestError" class="text-danger">{{ requestError }}</h3>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

	import axios from "axios";
	import {Chart,
		TimeScale,
		LinearScale,
		Tooltip,
		Title,
		Legend,
		Filler} from "chart.js";
	import {CandlestickController,
		CandlestickElement} from "chartjs-chart-financial";
	import { onMounted, ref } from "vue";

	import useAppStore from "../../stores/App";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";

	const emit = defineEmits([
		"update:interval",
	]);

	const appStore = useAppStore();
	const stockStore = useStockStore();
	const stockCandleStore = useStockCandleStore();

	const chartInstance = ref(null);
	const loading = ref(true);

	const selectedCandleInterval = ref("5m");
	const barThickness = ref(null);
	const chartRef = ref(null);
	const candles = ref([
	]);
	const requestError = ref("");
	const symbol = ref(null);

	const props = defineProps({
		cik: [
			String,
		],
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

		emit("update:interval", interval);

		await getStockCandle();

		setChart();
	};

	const getStockCandle = async () => 
	{
		loading.value = true;

		function convertCandles(data) 
		{
			return data
				.map(({ open, close, high, low, end }) => 
				{
					if (open == null || close == null || high == null || low == null) 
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
				})
				.filter(
					// 🚀 only real candles go into the chart
					(candle) => 
					{
						return candle !== null;
					}
				);
		}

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
			symbol.value = stockStore.stock[props.cik].symbol;

			let relevantCandleCount;

			let response;

			switch (selectedCandleInterval.value) 
			{
				case "1m":
					relevantCandleCount = 360;

					barThickness.value = 1;
					response = await authAxios.get(`/stock-candle-1m/read/${symbol.value}`);
					break;

				case "3m":
					relevantCandleCount = 120;

					barThickness.value = 3;
					response = await authAxios.get(`/stock-candle-3m/read/${symbol.value}`);
					break;

				case "5m":
					relevantCandleCount = 160;

					barThickness.value = 3;
					response = await authAxios.get(`/stock-candle-5m/read/${symbol.value}`);
					break;

				case "15m":
					relevantCandleCount = 160;

					barThickness.value = 3;
					response = await authAxios.get(
						`/stock-candle-15m/read/${symbol.value}`
					);
					break;

				case "1h":
					relevantCandleCount = 300;

					barThickness.value = 2;
					response = await authAxios.get(
						`/stock-candle-60m/read/${symbol.value}`
					);
					break;

				case "1d":
					relevantCandleCount = 365;

					barThickness.value = 10;
					response = await authAxios.get(
						`/stock-candle-1440m/read/${symbol.value}`
					);
					break;

				default:
					break;
			}

			const foramttedcandles = convertCandles(response.data.candles);

			candles.value = foramttedcandles.slice(0, relevantCandleCount);

			stockCandleStore.addStockCandle(
				selectedCandleInterval.value,
				props.cik,
				candles.value
			);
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
							unchanged: "white",
						},
						backgroundColors: {
							up: "#30cc5a",
							down: "#f63538",
							unchanged: "white",
						},
					},
				],
			},
			options: {
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: false,
						labels: {
							color: "white", // This makes the legend text white
						},
					},
					tooltip: {
						mode: "nearest",
						intersect: true,
						callbacks: {
							title: (tooltipItems) => 
							{
								// Show date
								const item = tooltipItems[0];
								const date = new Date(item.raw.x);
								// e.g., "Jul 20, 2025, 9:31:00 AM"
								return date.toLocaleString();
							},
							label: () => 
							{
								// Suppress default label
								return "";
							},
							afterBody: (tooltipItems) => 
							{
								const item = tooltipItems[0];
								const { o, h, l, c } = item.raw;
								return [
									`Open: $${o.toFixed(2)}`,
									`High: $${h.toFixed(2)}`,
									`Low: $${l.toFixed(2)}`,
									`Close: $${c.toFixed(2)}`,
								];
							},
						},
					},
				},
				scales: {
					x: {
						type: "time",
						ticks: {
							source: "auto",
							color: "white",
						},
					},
					y: {
						ticks: {
							callback: (value) => 
							{
								return `$${Number(value).toFixed(2)}`;
							},
							color: "white",
						},
					},
				},
			},
		});
	};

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

		await changeCandleInterval(selectedCandleInterval.value);

		loading.value = false;
	});
</script>
