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
		Legend,
		Filler
	} from "chart.js";

	import { onMounted, ref } from "vue";

	import { chartColors } from "@/plugins/chart-theme";
	import { formatPrice } from "@/plugins/format-price";

	Chart.register(
		CategoryScale,
		Filler,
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

	const down = chartColors.down;
	const up = chartColors.up;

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

		// Candles are newest first. Same rule as the % change in the header: latest close vs oldest open.
		const latestClose = props.candles[0].c;
		const oldestOpen = props.candles[props.candles.length - 1].o;

		const lineColor = latestClose >= oldestOpen ? up : down;
		const areaColor = latestClose >= oldestOpen ? "rgba(54, 227, 161, 0.08)" : "rgba(255, 92, 138, 0.08)";

		chartInstance.value = new Chart(ctx, {
			type: "line",
			data: {
				datasets: [
					{
						label: "Close",
						backgroundColor: areaColor,
						borderColor: lineColor,
						pointBackgroundColor: lineColor,
						pointHoverRadius: 4,
						data: props.candles.map(c => ({
							x: new Date(c.x),
							y: c.c
						})),
						pointRadius: 0,
						tension: 0,
						fill: "start",
						borderWidth: 2,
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
						mode: "index",
						intersect: false,
						enabled: true,
						callbacks: {
							label: (item) =>
							{
								return ` ${formatPrice(Number(item.parsed.y))}`;
							},
						},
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
								return new Date(c.x).getMonth() + 1 + "/" + new Date(c.x).getDate()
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
							maxTicksLimit: 8,
							maxRotation: 0,
							align: "inner",
						},
						grid: {
							color: chartColors.grid,
						},
					},
					y: {
						position: "right",
						ticks: {
							callback: (v) => formatPrice(Number(v)),
						},
						grid: {
							color: chartColors.grid,
						},
					}
				}
			}
		});
	};

	onMounted(setChart);
</script>
