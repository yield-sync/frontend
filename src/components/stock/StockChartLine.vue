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
			required: true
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
						fill: false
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
						fill: false
					},
				]
			},
			options: {
				animations: false,
				maintainAspectRatio: false,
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
						type: "time",

						ticks: {
							source: "auto",
							color: "white",
							maxTicksLimit: 10,
						},

					},
					y: {
						ticks: {
							color: "white",
							callback: (v) => `$${v.toFixed(2)}`
						}
					}
				}
			}
		});
	};

	onMounted(setChart);
</script>
