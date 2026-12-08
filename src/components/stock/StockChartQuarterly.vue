<template>
	<canvas ref="chartRef"></canvas>
</template>

<script setup>
	import {
		BarController,
		BarElement,
		CategoryScale,
		Chart,
		Legend,
		LinearScale,
		Tooltip,
	} from "chart.js";
	import { onBeforeUnmount, onMounted, ref, watch } from "vue";

	import { chartColors } from "@/plugins/chart-theme";


	Chart.register(BarController, BarElement, CategoryScale, Legend, LinearScale, Tooltip);

	/**
	* Quarterly bars for one field of the earnings rows: "eps" or "revenue". Reported values always; analyst estimates
	* only when there are any.
	*/
	const props = defineProps({
		/** Earnings rows, oldest first */
		earnings: {
			type: Array,
			required: true,
		},
		field: {
			type: String,
			required: true,
			validator: (value) => ["eps", "revenue"].includes(value),
		},
	});

	const chartRef = ref(null);

	let chart = null;


	const format = (value) =>
	{
		if (props.field === "revenue")
		{
			return Intl.NumberFormat("en-US", {
				notation: "compact",
				style: "currency",
				currency: "USD",
				maximumFractionDigits: 2,
			}).format(value);
		}

		return Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
	};

	/** "Sep 2024": the quarter's end date, which is what the filing reports */
	const quarterLabel = (reportDate) =>
	{
		return new Date(`${reportDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });
	};

	const draw = () =>
	{
		if (!chartRef.value) return;

		chart?.destroy();

		const actual = props.earnings.map((e) =>
		{
			return e[`${props.field}_actual`];
		});

		const estimated = props.earnings.map((e) =>
		{
			return e[`${props.field}_estimated`];
		});

		const datasets = [
			{
				label: "Reported",
				data: actual,
				backgroundColor: chartColors.lavender,
				borderColor: chartColors.lavender,
				barPercentage: 0.5,
			},
		];

		if (estimated.some((v) => v !== null))
		{
			datasets.push({
				label: "Estimated",
				data: estimated,
				backgroundColor: chartColors.lavenderDim,
				borderColor: chartColors.lavender,
				borderWidth: 1,
				barPercentage: 0.7,
			});
		}

		chart = new Chart(chartRef.value.getContext("2d"), {
			type: "bar",
			data: {
				labels: props.earnings.map((e) => quarterLabel(e.report_date)),
				datasets,
			},
			options: {
				animation: false,
				maintainAspectRatio: false,
				plugins: {
					legend: { display: datasets.length > 1, position: "bottom", align: "start" },
					tooltip: {
						callbacks: {
							label: (item) => `${item.dataset.label}: ${format(item.raw)}`,
						},
					},
				},
				scales: {
					x: {
						stacked: datasets.length > 1,
						grid: { display: false },
					},
					y: {
						grid: { color: chartColors.grid },
						ticks: { callback: (value) => format(value) },
					},
				},
			},
		});
	};

	onMounted(draw);

	watch(() => props.earnings, draw);

	onBeforeUnmount(() =>
	{
		chart?.destroy();
	});
</script>
