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
			<figure class="pie__chart">
				<div class="pie__canvas">
					<canvas ref="currentRef" role="img" :aria-label="`Current allocation by ${sliceBy}`"></canvas>
				</div>
				<figcaption v-if="showTarget">Current</figcaption>
			</figure>

			<figure v-show="showTarget" class="pie__chart">
				<div class="pie__canvas">
					<canvas ref="targetRef" role="img" aria-label="Target allocation by sector"></canvas>
				</div>
				<figcaption>Target</figcaption>
			</figure>

			<ul class="pie__legend" :class="{ 'pie__legend--target': bySector }">
				<li v-if="bySector" class="pie__columns">
					<span></span>
					<span></span>
					<span>Current</span>
					<span>Target</span>
				</li>
				<li v-for="slice in slices" :key="slice.label">
					<span class="pie__swatch" :style="{ background: slice.color }"></span>
					<span>{{ slice.label }}</span>
					<span class="hud-num">{{ slice.value.toFixed(2) }}%</span>
					<template v-if="bySector">
						<form v-if="slice.sector" class="pie__edit" @submit.prevent="updateTarget(slice.sector)" novalidate>
							<input
								v-model="drafts[slice.sector]"
								class="pie__input hud-num"
								type="number"
								step="any"
								min="0"
								max="100"
								placeholder="—"
								:aria-label="`${slice.sector} target percent`"
							/>
							<span>%</span>
							<VBtn
								type="submit"
								size="small"
								color="primary"
								variant="flat"
								:disabled="!isChanged(slice.sector)"
								:loading="saving === slice.sector"
							>
								Update
							</VBtn>
						</form>
						<span v-else class="hud-num">{{ slice.target.toFixed(2) }}%</span>
					</template>
				</li>
			</ul>
		</div>

		<p v-if="requestError" class="hud-alert mt-3" role="alert">{{ requestError }}</p>

		<p v-if="bySector && !hasTargets" class="hud-muted mt-3">
			Set a sector target to see the target chart.
		</p>
	</section>
</template>

<script setup>
	import { ArcElement, Chart, PieController, Tooltip } from "chart.js";
	import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

	import { errorMessage, setSectorAllocation } from "@/api";
	import { chartColors } from "@/plugins/chart-theme";


	Chart.register(ArcElement, PieController, Tooltip);

	const SLICE_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];

	const props = defineProps({
		portfolioId: {
			type: [String, Number],
			required: true,
		},
		positions: {
			type: Array,
			required: true,
		},
		sectors: {
			type: Array,
			required: true,
		},
	});

	const emit = defineEmits(["targets-changed"]);

	const sliceBy = ref("sector");
	const bySector = computed(() => sliceBy.value === "sector");

	// Target per sector, as typed
	const drafts = ref({});
	const saving = ref(null);
	const requestError = ref("");
	const currentRef = ref(null);
	const targetRef = ref(null);

	let currentChart = null;
	let targetChart = null;

	const hasTargets = computed(() => props.sectors.some((s) => Number(s.target_percent) > 0));

	/** Targets are set per sector, so there is no target chart by position */
	const showTarget = computed(() => bySector.value && hasTargets.value);

	const savedTarget = (sector) =>
	{
		const found = props.sectors.find((s) => s.sector === sector);

		return found && found.target_percent !== null ? Number(found.target_percent) : null;
	};

	const isChanged = (sector) =>
	{
		const draft = drafts.value[sector];

		if (draft === "" || draft === null || draft === undefined) return false;

		return Number(draft) !== savedTarget(sector);
	};

	// Reset the inputs whenever fresh data arrives
	watch(
		() => props.sectors,
		(sectors) =>
		{
			drafts.value = Object.fromEntries(sectors.map((s) => [s.sector, savedTarget(s.sector) ?? ""]));
		},
		{ immediate: true }
	);

	const updateTarget = async (sector) =>
	{
		if (!isChanged(sector)) return;

		requestError.value = "";
		saving.value = sector;

		try
		{
			const percent = Math.min(100, Math.max(0, Number(drafts.value[sector])));

			await setSectorAllocation(props.portfolioId, sector, percent);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't update the target.");
		}
		finally
		{
			saving.value = null;
		}
	};

	/** One entry per slice with its current and target percent, so both charts give a sector the same color */
	const slices = computed(() =>
	{
		const rows = sliceBy.value === "sector"
			? props.sectors.map((s) =>
			{
				const target = Number(s.target_percent ?? 0);

				return { label: s.sector, sector: s.sector, value: Number(s.actual_percent), target };
			})
			: props.positions.map((p) =>
			{
				return { label: p.symbol?.toUpperCase() || p.name, value: Number(p.percent_allocation), target: 0 };
			});

		const sorted = rows.filter((r) => r.value > 0 || r.target > 0).sort(
			(a, b) => b.value - a.value || b.target - a.target
		);

		// Only eight colors stay distinct, so the smallest share the last one
		if (sorted.length > SLICE_COLORS.length)
		{
			const rest = sorted.splice(SLICE_COLORS.length - 1);

			sorted.push({
				label: sliceBy.value === "sector" ? "Other sectors" : "Other holdings",
				value: rest.reduce((sum, r) => sum + r.value, 0),
				target: rest.reduce((sum, r) => sum + r.target, 0),
			});
		}

		const result = sorted.map((r, i) => ({ ...r, color: SLICE_COLORS[i] }));

		const unallocated = Math.max(0, 100 - result.reduce((sum, r) => sum + r.value, 0));
		const untargeted = bySector.value ? Math.max(0, 100 - result.reduce((sum, r) => sum + r.target, 0)) : 0;

		if (unallocated > 0.005 || untargeted > 0.005)
		{
			result.push({ label: "Unallocated", value: unallocated, target: untargeted, color: chartColors.tick });
		}

		return result;
	});

	/**
	* @param key "value" for the current chart, "target" for the target chart
	*/
	const chartData = (key) =>
	{
		return {
			labels: slices.value.map((s) => s.label),
			datasets: [
				{
					data: slices.value.map((s) => s[key]),
					backgroundColor: slices.value.map((s) => s.color),
					// Gap between slices, in the panel color
					borderColor: "#0E1A30",
					borderWidth: 2,
				},
			],
		};
	};

	const createChart = (canvas, key) =>
	{
		return new Chart(canvas, {
			type: "pie",
			data: chartData(key),
			options: {
				maintainAspectRatio: false,
				plugins: {
					// The list beside the pies is the legend; other charts register Chart.js's Legend globally
					legend: { display: false },
					tooltip: {
						callbacks: {
							label: (item) => ` ${item.parsed.toFixed(2)}%`,
						},
					},
				},
			},
		});
	};

	onMounted(() =>
	{
		currentChart = createChart(currentRef.value, "value");
		targetChart = createChart(targetRef.value, "target");
	});

	watch(slices, () =>
	{
		currentChart.data = chartData("value");
		currentChart.update();

		targetChart.data = chartData("target");
		targetChart.update();
	});

	onBeforeUnmount(() =>
	{
		currentChart.destroy();
		targetChart.destroy();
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

	.pie__chart {
		margin: 0;
		text-align: center;

		figcaption {
			margin-top: 10px;
		}
	}

	.pie__canvas {
		position: relative;
		width: 260px;
		height: 260px;
	}

	.pie__legend {
		flex: 1;
		min-width: 240px;
		max-width: 520px;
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

	.pie__legend--target li {
		grid-template-columns: 12px 1fr 72px 190px;
		text-align: right;

		span:nth-child(2) {
			text-align: left;
		}
	}

	.pie__edit {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 6px;
	}

	.pie__input {
		width: 70px;
		padding: 4px 8px;
		text-align: right;
		color: $lavender;
		background: rgba($abyss, 0.6);
		border: 1px solid $grid;
		outline: none;

		&:focus {
			border-color: $lavender;
		}
	}

	.pie__swatch {
		width: 12px;
		height: 12px;
	}
</style>
