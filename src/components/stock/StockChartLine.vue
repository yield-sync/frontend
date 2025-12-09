<template>
	<canvas ref="chartRef"></canvas>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

	import {
		Chart,
		CategoryScale,
		LinearScale,
		LineController,
		PointElement,
		LineElement,
		TimeScale,
		Title,
		Tooltip,
		Legend
	} from "chart.js";

	import { onMounted, ref, defineProps } from "vue";

	Chart.register(
		CategoryScale,
		Legend,
		LinearScale,
		LineController,
		LineElement,
		PointElement,
		TimeScale,
		Title,
		Tooltip,
	);

	const chartInstance = ref(null);

	const down = "#f63538";
	const up = "#30cc5a";

	const chartRef = ref(null);

	const props = defineProps({
		candles: {
			type: Array,
			required: true,
			validator: (value) => {
				// ensure each candle has o/h/l/c/x keys
				return Array.isArray(value) && (
					value.every(c =>
						c &&
						"x" in c &&
						"o" in c &&
						"h" in c &&
						"l" in c &&
						"c" in c
					)
				);
			}
		},

		selectedCandleInterval: {
			type: String,
			required: true,
			validator: (value) => ["1m", "3m", "5m", "15m", "1h", "1d"].includes(value)
		}
	});

	const setChart = () => {
		if (!chartRef.value)
		{
			console.error("Chart ref not found");

			return;
		}

		if (chartInstance.value) chartInstance.value.destroy();

		const ctx = chartRef.value.getContext("2d");

		if (!ctx)
		{
			return;
		}

		const firstClose = props.candles[0].c;

		const lastClose = props.candles[props.candles.length - 1].c;

		const lineColor = lastClose >= firstClose ? down : up;

		chartInstance.value = new Chart(ctx, {
			type: "line",
			data: {
				datasets: [
					{
						backgroundColor: lineColor,
						borderColor: lineColor,
						data: props.candles.map(c => ({
							x: new Date(c.x),
							y: c.c
						})),
						pointRadius: 0,
						tension: 0,
						fill: false,
						borderWidth: 2,
					},
					{
						backgroundColor: up,
						borderColor: up,
						showLine: false,
						data: props.candles.map(c => ({
							x: new Date(c.x),
							y: c.h
						})),
						pointRadius: 1,
						tension: 0,
						fill: false,
					},
					{
						backgroundColor: down,
						borderColor: down,
						showLine: false,
						data: props.candles.map(c => ({
							x: new Date(c.x),
							y: c.l
						})),
						pointRadius: 1,
						tension: 0,
						fill: false,
					},
				]
			},
			options: {
				//spanGaps: true,
				animations: false,
				maintainAspectRatio: false,
				//offsetAfterAutoskip: true,
				plugins: {
					legend: {
						display: false,
					},
					tooltip: {
						mode: "nearest",
						enabled: true
					}
				},
				scales: {
					x: {
						type: "category",
						labels: props.candles.map(c =>
						{
							if (!c.x)
							{
								return "";
							}
							else if (props.selectedCandleInterval === '1m')
							{
								return new Date(c.x).toLocaleTimeString([], {
									hour: "2-digit",
									minute: "2-digit",
									hour12: true
								});
							}
							else if (props.selectedCandleInterval === '3m')
							{
								return new Date(c.x).toLocaleTimeString([], {
									hour: "2-digit",
									minute: "2-digit",
									hour12: true
								});
							}
							else if (props.selectedCandleInterval === '5m')
							{
								return new Date(c.x).toLocaleTimeString([], {
									hour: "2-digit",
									minute: "2-digit",
									hour12: true
								});
							}
							else if (props.selectedCandleInterval === '15m')
							{
								return new Date(c.x).toLocaleTimeString([], {
									hour: "2-digit",
									minute: "2-digit",
									hour12: true
								});
							}
							else if (props.selectedCandleInterval === '1h')
							{
								return new Date(c.x).toLocaleTimeString([], {
									hour: "2-digit",
									minute: "2-digit",
									hour12: true
								});
							}
							else if (props.selectedCandleInterval === '1d')
							{
								return new Date(c.x).getMonth() + "/" + new Date(c.x).getDate()
							}
							else
							{
								return new Date(c.x).getTime();
							}
						}),
						reverse: true,
						time: {
							unit: true,
						},
						ticks: {
							source: "data",
							color: "white",
							maxTicksLimit: 10,
						},
						grid: {
							color: "#222222",
						},
					},
					y: {
						ticks: {
							color: "white",
							callback: (v) => `$${v.toFixed(2)}`,
						},
						grid: {
							color: "#222222",
						},
					}
				}
			}
		});
	};

	onMounted(setChart);
</script>
