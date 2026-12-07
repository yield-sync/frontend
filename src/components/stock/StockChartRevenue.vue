<template>
	<canvas ref="chartRef"></canvas>
</template>

<script setup>
import {
	Chart,
	CategoryScale,
	LinearScale,
	BarController,
	BarElement,
	Title,
	Tooltip,
	Legend
} from "chart.js";

import { ref, onMounted } from "vue";

import { chartColors } from "@/plugins/chart-theme";

Chart.register(
	CategoryScale,
	LinearScale,
	BarController,
	BarElement,
	Legend,
	Title,
	Tooltip,
);

const chartInstance = ref(null);
const chartRef = ref(null);

const props = defineProps({
	earnings: {
		type: Array,
		required: true
	}
});

const setChart = () => {
	if (!chartRef.value) return;
	if (chartInstance.value) chartInstance.value.destroy();

	const ctx = chartRef.value.getContext("2d");
	if (!ctx) return;

	// Category labels (X axis)
	const labels = props.earnings.map(e =>
		new Date(e.report_date).toLocaleDateString()
	);

	// Bar values (Y axis)
	const estimated = props.earnings.map(e => e.revenue_estimated);
	const actual = props.earnings.map(e => e.revenue_actual);

	chartInstance.value = new Chart(ctx, {
		type: "bar",
		data: {
			labels,
			datasets: [
				{
					label: "Actual",
					backgroundColor: chartColors.lavender,
					borderColor: chartColors.lavender,
					data: actual,
					barPercentage: .2
				},
				{
					label: "Estimated",
					backgroundColor: chartColors.lavenderDim,
					borderColor: chartColors.lavender,
					borderWidth: 1,
					data: estimated,
					barPercentage: .3,
				},

			]
		},
		options: {
			animations: false,
			maintainAspectRatio: false,
			plugins: {
				legend: { display: true, position: "bottom", align: "start" },
				tooltip: { enabled: true }
			},
			scales: {
				x: {
					type: "category",
					stacked: true,
					grid: {
						display: false,
					},
				},
				y: {
					ticks: {
						callback: (v) => Intl.NumberFormat("en-US", { notation: "compact", style: "currency", currency: "USD" }).format(v),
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
