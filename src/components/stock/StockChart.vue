<script setup>
	import { onMounted, ref } from "vue";
	import {Chart,
		TimeScale,
		LinearScale,
		Tooltip,
		Title,
		Legend,
		Filler} from "chart.js";
	import {CandlestickController,
		CandlestickElement} from "chartjs-chart-financial";
	import "chartjs-adapter-date-fns";

	// Register Chart.js components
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

	const chartRef = ref(null);

	onMounted(() =>
	{
		const ctx = chartRef.value.getContext("2d");

		new Chart(ctx, {
			type: "candlestick",
			data: {
				datasets: [
					{
						label: "ETH/USD",
						barThickness: 12, data: [
							{
								x: new Date("2023-07-01"),
								o: 1800,
								h: 1850,
								l: 1750,
								c: 1820
							},
							{
								x: new Date("2023-07-02"),
								o: 1820,
								h: 1900,
								l: 1800,
								c: 1880
							},
							{
								x: new Date("2023-07-03"),
								o: 1820,
								h: 1900,
								l: 1800,
								c: 1880
							},
							{
								x: new Date("2023-07-04"),
								o: 1820,
								h: 1900,
								l: 1800,
								c: 1880
							},
							{
								x: new Date("2023-07-05"),
								o: 1820,
								h: 1900,
								l: 1800,
								c: 1880
							},
						],
						color: {
							up: "#26a69a",
							down: "#ef5350",
							unchanged: "#999"
						}
					},
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: {
						display: false
					},
					tooltip: {
						mode: "index",
						intersect: false
					}
				},
				scales: {
					x: {
						type: "time",
						time: {
							unit: "day",
							tooltipFormat: "MMM dd"
						},
						ticks: {
							source: "auto",
							maxRotation: 0,
							autoSkip: true
						}
					},
					y: {
						beginAtZero: false,
						ticks: {
							callback: (value) =>
							{
								return `$${value}`;
							}
						}
					}
				}
			}
		});
	});
</script>

<template>
	<div class="w-100" style="position: relative; height: 600px;">
		<canvas ref="chartRef" class="w-100"></canvas>
	</div>
</template>
