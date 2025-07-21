<template>
	<div class="px-4 py-4 border border-primary rounded-lg" style="height: 600px;">
		<canvas ref="chartRef"></canvas>
	</div>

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
	import useStockCandle1mStore from "../../stores/StockCandle1m";


	const appStore = useAppStore();
	const stockStore = useStockStore();
	const stockCandle1mStore = useStockCandle1mStore();

	const loading = ref(true);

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

	const getStockCandle1m = async () =>
	{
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
			const symbol = stockStore.stock[props.cik].symbol;

			const response = await authAxios.get(`/stock-candle-1m/read/${symbol}`);

			const foramttedcandles = convertCandles(response.data.candles);

			candles.value = foramttedcandles;

			stockCandle1mStore.addStockCandle1m(props.cik, foramttedcandles);
		}
		catch (error)
		{
			requestError.value = error.response?.data.message || error.message;
		}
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

		await getStockCandle1m();

		loading.value = false;

		new Chart(chartRef.value.getContext("2d"), {
			type: "candlestick",
			data: {
				datasets: [
					{
						label: symbol.value,
						barThickness: 12,
						data: candles.value,
						borderColors: {
							up: "green",
							down: "red",
							unchanged: "white"
						},
						backgroundColors: {
							up: "green",
							down: "red",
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
	});
</script>
