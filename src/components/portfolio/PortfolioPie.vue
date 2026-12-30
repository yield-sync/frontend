<template>
	<section class="hud-panel pie">
		<div class="pie__head">
			<h2 class="hud-section-title">Breakdown</h2>

			<div class="hud-seg" role="group" aria-label="Slice by">
				<button type="button" :aria-pressed="sliceBy === 'sector'" @click="sliceBy = 'sector'">Sector</button>
				<button type="button" :aria-pressed="sliceBy === 'position'" @click="sliceBy = 'position'">Position</button>
			</div>
		</div>

		<div class="pie__body">
			<div class="pie__canvas">
				<canvas ref="chartRef" role="img" :aria-label="`Allocation by ${sliceBy}`"></canvas>
			</div>

			<ul class="pie__legend">
				<li v-for="slice in slices" :key="slice.label">
					<span class="pie__swatch" :style="{ background: slice.color }"></span>
					<span>{{ slice.label }}</span>
					<span class="hud-num">{{ slice.value.toFixed(2) }}%</span>
				</li>
			</ul>
		</div>
	</section>
</template>

<script setup>
	import { ArcElement, Chart, PieController, Tooltip } from "chart.js";
	import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

	import { chartColors } from "@/plugins/chart-theme";


	Chart.register(ArcElement, PieController, Tooltip);

	const SLICE_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];

	const props = defineProps({
		positions: {
			type: Array,
			required: true,
		},
		sectors: {
			type: Array,
			required: true,
		},
	});

	const sliceBy = ref("sector");
	const chartRef = ref(null);

	let chart = null;

	const slices = computed(() =>
	{
		const rows = sliceBy.value === "sector"
			? props.sectors.map((s) => ({ label: s.sector, value: Number(s.actual_percent) }))
			: props.positions.map((p) => ({ label: p.symbol?.toUpperCase() || p.name, value: Number(p.percent_allocation) }));

		const sorted = rows.filter((r) => r.value > 0).sort((a, b) => b.value - a.value);

		// Only eight colors stay distinct, so the smallest share the last one
		if (sorted.length > SLICE_COLORS.length)
		{
			const rest = sorted.splice(SLICE_COLORS.length - 1);

			sorted.push({ label: "Other holdings", value: rest.reduce((sum, r) => sum + r.value, 0) });
		}

		const result = sorted.map((r, i) => ({ ...r, color: SLICE_COLORS[i] }));

		const unallocated = 100 - result.reduce((sum, r) => sum + r.value, 0);

		if (unallocated > 0.005)
		{
			result.push({ label: "Unallocated", value: unallocated, color: chartColors.tick });
		}

		return result;
	});

	const chartData = () =>
	{
		return {
			labels: slices.value.map((s) => s.label),
			datasets: [
				{
					data: slices.value.map((s) => s.value),
					backgroundColor: slices.value.map((s) => s.color),
					// Gap between slices, in the panel color
					borderColor: "#0E1A30",
					borderWidth: 2,
				},
			],
		};
	};

	onMounted(() =>
	{
		chart = new Chart(chartRef.value, {
			type: "pie",
			data: chartData(),
			options: {
				maintainAspectRatio: false,
				plugins: {
					tooltip: {
						callbacks: {
							label: (item) => ` ${item.parsed.toFixed(2)}%`,
						},
					},
				},
			},
		});
	});

	watch(slices, () =>
	{
		chart.data = chartData();
		chart.update();
	});

	onBeforeUnmount(() =>
	{
		chart.destroy();
	});
</script>

<style scoped lang="scss">
	.pie {
		margin-bottom: 24px;
	}

	.pie__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-bottom: 16px;
	}

	.pie__body {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 40px;
	}

	.pie__canvas {
		position: relative;
		width: 260px;
		height: 260px;
	}

	.pie__legend {
		flex: 1;
		min-width: 240px;
		max-width: 420px;
		list-style: none;
		padding: 0;

		li {
			display: grid;
			grid-template-columns: 12px 1fr auto;
			align-items: center;
			gap: 10px;
			padding: 6px 0;
		}
	}

	.pie__swatch {
		width: 12px;
		height: 12px;
	}
</style>
