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

import { ref, onMounted, defineProps } from "vue";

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
const down = "#f63538";
const up = "#30cc5a";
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
					label: "Actual Revenue",
					backgroundColor: "#9f75ff",
					borderColor: "#9f75ff",
					data: actual,
					barPercentage: .2
				},
				{
					label: "Estimated Revenue",
					backgroundColor: "#624999",
					borderColor: "#624999",
					data: estimated,
					barPercentage: .3,
				},

			]
		},
		options: {
			animations: false,
			maintainAspectRatio: false,
			plugins: {
				legend: { display: true, position: "bottom" },
				tooltip: { enabled: true }
			},
			scales: {
				x: {
					type: "category",
					ticks: { color: "white" },
					stacked: true,
					grid: {
						color: "#222222",
					},
				},
				y: {
					ticks: { color: "white" },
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
