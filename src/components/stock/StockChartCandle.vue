<template>
	<canvas ref="chartRef"></canvas>
</template>

<script setup>
	import "chartjs-adapter-date-fns";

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


	const chartInstance = ref(null);
	const loading = ref(true);

	const chartRef = ref(null);


	const props = defineProps({
		candles: {
			type: Array,
			required: true
		}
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

	const setChart = () =>
	{
		if (!chartRef.value)
		{
			console.log("Chart ref not found");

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
		};

		chartInstance.value = new Chart(ctx, {
			type: "candlestick",
			data: {
				datasets: [
					{
						label: "",
						barThickness: 1,
						data: props.candles,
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
						labels: {
							color: "white",
						},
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
							color: "white",
						}
					},
					y: {
						ticks: {
							callback: (value) =>
							{
								return `$${Number(value).toFixed(2)}`;
							},
							color: "white",
						}
					}
				},
			}
		});
	}

	onMounted(async () =>
	{
		loading.value = true;

		console.log(props.candles);

		await setChart();

		loading.value = false;
	});
</script>
