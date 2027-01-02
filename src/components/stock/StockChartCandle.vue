<template>
	<canvas ref="chartRef"></canvas>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

	import {
		Chart,
		TimeSeriesScale,
		LinearScale,
		Tooltip,
		Title,
		Legend,
		Filler
	} from "chart.js";
	import { CandlestickController, CandlestickElement } from "chartjs-chart-financial";
	import { onMounted, ref } from "vue";

	import { chartColors } from "@/plugins/chart-theme";
	import { formatPrice } from "@/plugins/format-price";


	Chart.register(
		CandlestickController,
		CandlestickElement,
		Filler,
		Legend,
		LinearScale,
		Title,
		TimeSeriesScale,
		Tooltip,
	);

	const chartInstance = ref(null);

	const chartRef = ref(null);

	const props = defineProps({
		candles: {
			type: Array,
			required: true
		}
	});

	const setChart = () =>
	{
		if (!chartRef.value)
		{
			console.error("Chart ref not found");

			return;
		}

		// Destroy existing chart before re-creating it
		if (chartInstance.value)
		{
			chartInstance.value.destroy();
		}

		const ctx = chartRef.value.getContext("2d");

		if (!ctx)
		{
			return;
		}

		chartInstance.value = new Chart(ctx, {
			type: "candlestick",
			data: {
				datasets: [
					{
						label: "",
						barThickness: 1,
						data: props.candles,
						borderColors: {
							up: chartColors.up,
							down: chartColors.down,
							unchanged: chartColors.tick
						},
						backgroundColors: {
							up: chartColors.up,
							down: chartColors.down,
							unchanged: chartColors.tick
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
									`Open: ${formatPrice(o)}`,
									`High: ${formatPrice(h)}`,
									`Low: ${formatPrice(l)}`,
									`Close: ${formatPrice(c)}`,
								];
							}
						}
					},
				},
				scales: {
					x: {
						// Evenly spaced candles, so closed-market hours take no room
						type: "timeseries",
						time: {
							displayFormats: {
								hour: "MMM d, ha",
							},
						},
						ticks: {
							source: "data",
							maxTicksLimit: 8,
							maxRotation: 0,
						},
						grid: {
							color: chartColors.grid,
						},
					},
					y: {
						position: "right",
						ticks: {
							callback: (value) =>
							{
								return formatPrice(Number(value));
							},
						},
						grid: {
							color: chartColors.grid,
						},
					}
				},
			}
		});
	};

	onMounted(() =>
	{
		setChart();
	});
</script>
