<template>
	<section class="hud-panel pie">
		<div class="pie__head">
			<h2 class="hud-section-title">Breakdown</h2>

			<div class="hud-seg" role="group" aria-label="Slice by">
				<button type="button" :aria-pressed="sliceBy === 'sector'" @click="sliceBy = 'sector'">Sector</button>
				<button type="button" :aria-pressed="sliceBy === 'industry'" @click="sliceBy = 'industry'">Industry</button>
				<button type="button" :aria-pressed="sliceBy === 'position'" @click="sliceBy = 'position'">Position</button>
			</div>
		</div>

		<slot name="form" :view="sliceBy"/>

		<div class="pie__body">
			<div v-show="positions.length" class="pie__charts">
				<figure v-show="showTarget" class="pie__chart">
					<div class="pie__canvas">
						<canvas ref="targetRef" role="img" :aria-label="`Target allocation by ${sliceBy}`"></canvas>
					</div>
					<figcaption>Target</figcaption>
				</figure>

				<figure class="pie__chart">
					<div class="pie__canvas">
						<canvas ref="currentRef" role="img" :aria-label="`Current allocation by ${sliceBy}`"></canvas>
					</div>
					<figcaption v-if="showTarget">Current</figcaption>
				</figure>
			</div>

			<ul class="pie__legend" :class="{ 'pie__legend--target': hasColumns }">
				<li v-if="hasColumns" class="pie__columns">
					<span class="pie__name">{{ sliceBy === "industry" ? "Industry" : "Sector" }}</span>
					<span class="pie__fixed">Target</span>
					<span class="pie__current">Current</span>
					<span class="pie__status">Drift</span>
					<ul class="pie__drift pie__key" aria-label="Drift bar colors">
						<li><span class="pie__swatch pie__swatch--actual"></span>Allocated</li>
						<li><span class="pie__swatch pie__swatch--target"></span>Target</li>
						<li><span class="pie__swatch pie__swatch--over"></span>Over</li>
						<li><span class="pie__swatch pie__swatch--under"></span>Under</li>
					</ul>
				</li>
				<li v-for="slice in legend" :key="slice.label">
					<span class="pie__swatch" :style="{ background: slice.color }"></span>
					<span class="pie__name">{{ slice.label }}</span>
					<template v-if="hasColumns">
						<form v-if="slice.name" class="pie__edit" @submit.prevent="updateTarget(slice.name)" novalidate>
							<input
								v-model="drafts[slice.name]"
								class="pie__input hud-num"
								type="number"
								step="any"
								min="0"
								max="100"
								placeholder="—"
								:aria-label="`${slice.name} target percent`"
							/>
							<span>%</span>
							<VBtn
								type="submit"
								size="small"
								color="primary"
								variant="flat"
								:class="{ 'pie__save--idle': !isChanged(slice.name) }"
								:disabled="!isChanged(slice.name)"
								:loading="saving === slice.name"
							>
								Update
							</VBtn>
						</form>
						<span v-else class="pie__fixed hud-num" :class="{ 'is-over': slice.target > 0.005 }">{{ slice.target.toFixed(2) }}%</span>
					</template>
					<span class="pie__current hud-num" :class="`is-${slice.drift?.status}`">{{ slice.value.toFixed(2) }}%</span>
					<template v-if="hasColumns">
						<span class="pie__status hud-num" :class="`is-${slice.drift?.status}`">{{ slice.drift?.text }}</span>
						<div class="pie__drift">
							<DriftGauge
								v-if="slice.drift"
								:allocated="slice.value"
								:target="slice.drift.target"
								:label="slice.drift.ariaLabel"
							/>
						</div>
					</template>
				</li>
			</ul>
		</div>

		<p v-if="!legend.length" class="hud-muted mt-3">
			Nothing to compare yet. Add holdings or set a target to see how your portfolio lines up.
		</p>

		<p v-if="requestError" class="hud-alert mt-3" role="alert">{{ requestError }}</p>

		<p v-if="hasColumns && !hasTargets" class="hud-muted mt-3">
			Set a {{ sliceBy }} target to see the target chart.
		</p>

		<p v-if="sliceBy === 'industry'" class="hud-muted mt-3">
			Industry targets are optional. Clear one and press Update to remove it.
		</p>
	</section>
</template>

<script setup>
	import { ArcElement, Chart, PieController, Tooltip } from "chart.js";
	import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

	import {
		deleteIndustryAllocation,
		deleteSectorAllocation,
		errorMessage,
		setIndustryAllocation,
		setSectorAllocation,
	} from "@/api";
	import DriftGauge from "@/components/DriftGauge.vue";
	import { chartColors } from "@/plugins/chart-theme";


	Chart.register(ArcElement, PieController, Tooltip);

	const SLICE_COLORS = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"];

	/** Drift within this many points counts as on target */
	const ON_TARGET_TOLERANCE = 1;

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
		industries: {
			type: Array,
			required: true,
		},
	});

	const emit = defineEmits(["targets-changed"]);

	const sliceBy = ref("sector");

	/** Sectors and industries have targets; positions don't */
	const hasColumns = computed(() => sliceBy.value !== "position");

	const groups = computed(() =>
	{
		const source = sliceBy.value === "industry" ? props.industries : props.sectors;

		return source.map((g) =>
		{
			return {
				name: sliceBy.value === "industry" ? g.industry : g.sector,
				value: Number(g.actual_percent),
				target: g.target_percent === null ? null : Number(g.target_percent),
			};
		});
	});

	// Target per sector or industry, as typed
	const drafts = ref({});
	const saving = ref(null);
	const requestError = ref("");
	const currentRef = ref(null);
	const targetRef = ref(null);

	let currentChart = null;
	let targetChart = null;

	const hasTargets = computed(() => groups.value.some((g) => g.target > 0));

	const showTarget = computed(() => hasColumns.value && hasTargets.value);

	const savedTarget = (name) =>
	{
		return groups.value.find((g) => g.name === name)?.target ?? null;
	};

	/** An emptied input counts as a change when there is a target to remove */
	const isChanged = (name) =>
	{
		const draft = drafts.value[name];

		if (draft === "" || draft === null || draft === undefined) return savedTarget(name) !== null;

		return Number(draft) !== savedTarget(name);
	};

	// Reset the inputs whenever fresh data arrives or the view changes
	watch(
		groups,
		(list) =>
		{
			drafts.value = Object.fromEntries(list.map((g) => [g.name, g.target ?? ""]));
		},
		{ immediate: true }
	);

	const updateTarget = async (name) =>
	{
		if (!isChanged(name)) return;

		const byIndustry = sliceBy.value === "industry";
		const draft = drafts.value[name];

		requestError.value = "";
		saving.value = name;

		try
		{
			if (draft === "" || draft === null)
			{
				const remove = byIndustry ? deleteIndustryAllocation : deleteSectorAllocation;

				await remove(props.portfolioId, name);
			}
			else
			{
				const save = byIndustry ? setIndustryAllocation : setSectorAllocation;

				await save(props.portfolioId, name, Math.min(100, Math.max(0, Number(draft))));
			}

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

	/** How far a sector or industry is from its target, for the bar under its row */
	const driftOf = (name, actual) =>
	{
		const target = savedTarget(name);
		const percent = (n) => `${n.toFixed(2)}%`;
		const ariaLabel = `${name}: ${percent(actual)} allocated`;

		if (target === null) return { target, status: "none", text: "No target", ariaLabel: `${ariaLabel}, no target` };

		const drift = Math.round((actual - target) * 100) / 100;
		const result = { target, status: "ok", text: "On target", ariaLabel: `${ariaLabel}, target ${percent(target)}` };

		if (Math.abs(drift) <= ON_TARGET_TOLERANCE) return result;

		if (drift > 0) return { ...result, status: "over", text: `${percent(drift)} over` };

		return { ...result, status: "under", text: `${percent(-drift)} under` };
	};

	/** Every row of the list, colored like its slice */
	const rows = computed(() =>
	{
		const source = hasColumns.value
			? groups.value.map((g) => ({ label: g.name, name: g.name, value: g.value, target: g.target ?? 0 }))
			: props.positions.map((p) =>
			{
				return { label: p.symbol?.toUpperCase() || p.name, value: Number(p.percent_allocation), target: 0 };
			});

		// A group with a target of 0 stays listed so it can still be edited
		const listed = source.filter((r) => r.value > 0 || r.target > 0 || savedTarget(r.name) !== null);

		listed.sort((a, b) => b.value - a.value || b.target - a.target);

		// Only eight colors stay distinct, so the smallest share the last one
		const last = SLICE_COLORS.length - 1;

		return listed.map((r, i) =>
		{
			const drift = hasColumns.value ? driftOf(r.name, r.value) : null;

			return { ...r, drift, color: SLICE_COLORS[Math.min(i, last)] };
		});
	});

	const unallocatedRow = computed(() =>
	{
		const unallocated = Math.max(0, 100 - rows.value.reduce((sum, r) => sum + r.value, 0));
		const targeted = rows.value.reduce((sum, r) => sum + r.target, 0);
		const untargeted = hasColumns.value ? Math.max(0, 100 - targeted) : 0;

		if (unallocated <= 0.005 && untargeted <= 0.005) return null;

		return { label: "Unallocated", value: unallocated, target: untargeted, color: chartColors.tick };
	});

	const legend = computed(() => (unallocatedRow.value ? [...rows.value, unallocatedRow.value] : rows.value));

	/** The pies fold everything past the eighth color into one slice */
	const slices = computed(() =>
	{
		const result = [...rows.value];

		if (result.length > SLICE_COLORS.length)
		{
			const rest = result.splice(SLICE_COLORS.length - 1);

			result.push({
				label: { sector: "Other sectors", industry: "Other industries", position: "Other holdings" }[sliceBy.value],
				value: rest.reduce((sum, r) => sum + r.value, 0),
				target: rest.reduce((sum, r) => sum + r.target, 0),
				color: rest[0].color,
			});
		}

		return unallocatedRow.value ? [...result, unallocatedRow.value] : result;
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
		align-items: flex-start;
		justify-content: center;
		gap: 24px;
	}

	// Two rows, one column, left of the table: target above current
	.pie__charts {
		display: grid;
		grid-template-columns: 1fr;
		border: 1px dashed $grid;
	}

	.pie__chart {
		margin: 0;
		padding: 20px;
		text-align: center;

		figcaption {
			margin-top: 10px;
		}
	}

	// The line between the two cells, only when both charts show
	.pie__chart:not([style*="display: none"]) + .pie__chart {
		border-top: 1px dashed $grid;
	}

	.pie__canvas {
		position: relative;
		width: 220px;
		height: 220px;
	}

	.pie__legend {
		flex: 1;
		min-width: 240px;
		list-style: none;
		padding: 0;

		> li {
			display: grid;
			grid-template-columns: 12px 1fr auto;
			align-items: center;
			gap: 10px;
			padding: 6px 0;
		}
	}

	// Name, target, current, drift, bar
	.pie__legend--target {
		min-width: 868px;

		> li {
			grid-template-columns: 12px 170px 190px 72px 124px 240px;
			grid-template-areas: "swatch name target current status drift";
			column-gap: 16px;
			text-align: right;
		}
	}

	.pie__legend--target .pie__swatch {
		grid-area: swatch;
	}

	.pie__name {
		grid-area: name;
		text-align: left;
	}

	.pie__current {
		grid-area: current;
	}

	.pie__legend--target li > .pie__edit,
	.pie__legend--target li > .pie__fixed {
		grid-area: target;
		justify-content: flex-start;
		text-align: left;
	}

	.pie__edit {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.pie__input {
		width: 70px;
		padding: 4px 8px;
		text-align: right;
		color: white;
		background: rgba($abyss, 0.6);
		border: 1px solid $grid;
		outline: none;

		&:focus {
			border-color: white;
		}
	}

	.pie__swatch {
		width: 12px;
		height: 12px;
	}

	.pie__save--idle {
		visibility: hidden;
	}

	// Green when below the target, red when over it
	.pie__current.is-under {
		color: $mint;
	}

	.pie__current.is-over {
		color: $flare;
	}

	// Share of the portfolio no target covers yet
	.pie__fixed.is-over {
		color: $flare;
	}

	.pie__drift {
		grid-area: drift;
	}

	.pie__status {
		grid-area: status;
		text-align: left;
		white-space: nowrap;
		color: $fog;

		&.is-ok {
			color: $sonar;
		}

		&.is-over {
			color: $flare;
		}

		&.is-under {
			color: $amber;
		}
	}

	// Bar colors, as the heading of the bar column
	.pie__key {
		display: flex;
		gap: 14px;
		list-style: none;
		padding: 0;
		font-size: 0.75rem;

		li {
			display: flex;
			align-items: center;
			gap: 5px;
		}

		.pie__swatch {
			width: 10px;
			height: 10px;
			grid-area: auto;
		}
	}

	.pie__swatch--actual {
		background: $sonar;
	}

	.pie__swatch--target {
		background: $lavender;
	}

	.pie__swatch--over {
		background: $flare;
	}

	.pie__swatch--under {
		border: 1px dashed $amber;
	}

	// Grid lines, so a row and its numbers are easy to follow
	.pie__legend {
		border-top: 1px solid $grid;

		> li {
			border-bottom: 1px solid $grid;
		}
	}

	.pie__legend--target {
		border-top: 0;

		> li {
			grid-template-columns: 36px 190px 176px 96px 132px minmax(216px, 1fr);
			column-gap: 0;
			padding: 0;
		}

		> li > .pie__swatch {
			justify-self: center;
		}

		> li > .pie__name,
		> li > .pie__status,
		> li > .pie__drift,
		> li > .pie__current,
		> li > .pie__edit,
		> li > .pie__fixed {
			align-self: stretch;
			display: flex;
			align-items: center;
			min-height: 45px;
			padding: 4px 12px;
		}

		> li > .pie__drift:not(.pie__key) {
			flex-direction: column;
			align-items: stretch;
			justify-content: center;
			padding: 4px 16px;
		}


		> li > .pie__key {
			gap: 10px;
			padding-right: 0;
		}
	}

	// On a narrow screen each row stacks: name, then the numbers, then the bar
	@media (max-width: 980px) {
		.pie__legend {
			flex-basis: 100%;
			min-width: 0;
			width: 100%;
		}

		.pie__legend--target > li {
			grid-template-columns: 36px 176px minmax(0, 1fr);
			grid-template-areas:
				"swatch name name"
				". target current"
				". status status"
				". drift drift";
		}

		.pie__legend--target > li.pie__columns {
			grid-template-areas:
				". name name"
				". target current"
				". drift drift";
		}

		.pie__legend--target > li > .pie__name,
		.pie__legend--target > li > .pie__status,
		.pie__legend--target > li > .pie__drift,
		.pie__legend--target > li > .pie__current,
		.pie__legend--target > li > .pie__edit,
		.pie__legend--target > li > .pie__fixed {
			min-height: 0;
			border-left: 0;
		}

		.pie__key {
			flex-wrap: wrap;
		}

		.pie__legend--target > li.pie__columns > .pie__status {
			display: none;
		}

		.pie__legend--target > li > .pie__edit,
		.pie__legend--target > li > .pie__fixed {
			padding-right: 0;
		}

		.pie__legend--target > li > .pie__current {
			justify-content: flex-start;
		}
	}
</style>
