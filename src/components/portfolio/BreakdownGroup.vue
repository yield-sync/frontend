<template>
	<div class="pie__group">
		<div v-if="title" class="pie__group-head">
			<h3 class="hud-section-title">{{ title }}</h3>
			<span class="hud-muted hud-num">{{ note }}</span>
		</div>

		<div class="pie__body">
			<div v-show="held || showTarget || showAssigned" class="pie__charts">
				<figure v-show="showTarget" class="pie__chart">
					<div class="pie__canvas">
						<canvas ref="targetRef" role="img" :aria-label="`${title || view} target allocation`"></canvas>
					</div>
					<figcaption>Target</figcaption>
				</figure>

				<figure v-show="showAssigned" class="pie__chart">
					<div class="pie__canvas">
						<canvas ref="assignedRef" role="img" :aria-label="`${title || view} actual target`"></canvas>
					</div>
					<figcaption>Actual Target</figcaption>
				</figure>

				<figure v-show="held" class="pie__chart">
					<div class="pie__canvas">
						<canvas ref="currentRef" role="img" :aria-label="`${title || view} actual allocation`"></canvas>
					</div>
					<figcaption v-if="showTarget || showAssigned">Actual</figcaption>
				</figure>
			</div>

			<ul class="pie__legend pie__legend--target">
				<li class="pie__columns">
					<span class="pie__name">{{ view === "industry" ? "Industry" : "Sector" }}</span>
					<span class="pie__fixed">Target</span>
					<span class="pie__assigned">Actual Target</span>
					<span class="pie__current">Actual Percent</span>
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
					<span class="pie__assigned hud-num">{{ slice.assigned.toFixed(2) }}%</span>
					<span class="pie__current hud-num" :class="`is-${slice.drift?.status}`">{{ slice.value.toFixed(2) }}%</span>
					<span class="pie__status hud-num" :class="`is-${slice.drift?.status}`">{{ slice.drift?.text }}</span>
					<div class="pie__drift">
						<DriftGauge
							v-if="slice.drift"
							:allocated="slice.value"
							:target="slice.drift.target"
							:label="slice.drift.ariaLabel"
						/>
					</div>
				</li>
			</ul>
		</div>

		<p v-if="requestError" class="hud-alert mt-3" role="alert">{{ requestError }}</p>
	</div>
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
		// "sector" or "industry"
		view: {
			type: String,
			required: true,
		},
		// [{ label, name, value, target, assigned }], target null if none is set
		items: {
			type: Array,
			required: true,
		},
		// Whether anything is held in what these items are shares of
		held: {
			type: Boolean,
			required: true,
		},
		title: {
			type: String,
			default: "",
		},
		note: {
			type: String,
			default: "",
		},
	});

	const emit = defineEmits(["targets-changed"]);

	// Target per sector or industry, as typed
	const drafts = ref({});
	const saving = ref(null);
	const requestError = ref("");
	const currentRef = ref(null);
	const targetRef = ref(null);
	const assignedRef = ref(null);

	let currentChart = null;
	let targetChart = null;
	let assignedChart = null;

	const hasTargets = computed(() => props.items.some((i) => i.target > 0));

	const showTarget = computed(() => hasTargets.value);

	/** Whether any holding here has a Target Percent of its own */
	const showAssigned = computed(() => props.items.some((i) => i.assigned > 0));

	const savedTarget = (name) =>
	{
		return props.items.find((i) => i.name === name)?.target ?? null;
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
		() => props.items,
		(list) =>
		{
			drafts.value = Object.fromEntries(list.map((i) => [i.name, i.target ?? ""]));
		},
		{ immediate: true }
	);

	const updateTarget = async (name) =>
	{
		if (!isChanged(name)) return;

		const byIndustry = props.view === "industry";
		const draft = drafts.value[name];

		requestError.value = "";
		saving.value = name;

		try
		{
			if (draft === "" || draft === null)
			{
				// An industry block is titled by its sector
				await (byIndustry
					? deleteIndustryAllocation(props.portfolioId, props.title, name)
					: deleteSectorAllocation(props.portfolioId, name));
			}
			else
			{
				const percent = Math.min(100, Math.max(0, Number(draft)));

				await (byIndustry
					? setIndustryAllocation(props.portfolioId, props.title, name, percent)
					: setSectorAllocation(props.portfolioId, name, percent));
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
		// A group with a target of 0 stays listed so it can still be edited
		const listed = props.items.filter((i) => i.value > 0 || i.assigned > 0 || i.target !== null);

		listed.sort((a, b) => b.value - a.value || (b.target ?? 0) - (a.target ?? 0));

		// Only eight colors stay distinct, so the smallest share the last one
		const last = SLICE_COLORS.length - 1;

		return listed.map((item, i) =>
		{
			const drift = driftOf(item.name, item.value);
			const color = SLICE_COLORS[Math.min(i, last)];

			return { ...item, target: item.target ?? 0, drift, color };
		});
	});

	const unallocatedRow = computed(() =>
	{
		const used = rows.value.reduce((sum, r) => sum + r.value, 0);
		const targeted = rows.value.reduce((sum, r) => sum + r.target, 0);
		const unallocated = props.held ? Math.max(0, 100 - used) : 0;
		// Industry targets are optional, so a sector without any has nothing left over to point out
		const optional = props.view === "industry" && !hasTargets.value;
		const untargeted = !optional ? Math.max(0, 100 - targeted) : 0;

		const assigned = rows.value.reduce((sum, r) => sum + r.assigned, 0);
		const unassigned = showAssigned.value ? Math.max(0, 100 - assigned) : 0;

		// Shares are rounded, so ignore a few hundredths left over
		if (unallocated <= 0.05 && untargeted <= 0.015 && unassigned <= 0.015) return null;

		const color = chartColors.tick;

		return { label: "Unallocated", value: unallocated, target: untargeted, assigned: unassigned, color };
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
				label: props.view === "industry" ? "Other industries" : "Other sectors",
				value: rest.reduce((sum, r) => sum + r.value, 0),
				target: rest.reduce((sum, r) => sum + r.target, 0),
				assigned: rest.reduce((sum, r) => sum + r.assigned, 0),
				color: rest[0].color,
			});
		}

		return unallocatedRow.value ? [...result, unallocatedRow.value] : result;
	});

	/**
	* @param key "value" for the actual chart, "target" for the target chart, "assigned" for the actual target chart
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
		assignedChart = createChart(assignedRef.value, "assigned");
	});

	watch(slices, () =>
	{
		currentChart.data = chartData("value");
		currentChart.update();

		targetChart.data = chartData("target");
		targetChart.update();

		assignedChart.data = chartData("assigned");
		assignedChart.update();
	});

	onBeforeUnmount(() =>
	{
		currentChart.destroy();
		targetChart.destroy();
		assignedChart.destroy();
	});
</script>

<style scoped lang="scss">
	.pie__group + .pie__group {
		margin-top: 32px;
		padding-top: 24px;
		border-top: 1px solid $grid;
	}

	.pie__group-head {
		display: flex;
		align-items: baseline;
		gap: 12px;
		margin-bottom: 12px;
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
	}

	// Name, target, actual target, current, drift, bar
	.pie__legend--target {
		min-width: 868px;

		> li {
			display: grid;
			align-items: center;
			grid-template-columns: 12px 170px 150px 104px 104px 120px 160px;
			grid-template-areas: "swatch name target assigned current status drift";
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

	.pie__assigned {
		grid-area: assigned;
	}

	.pie__current {
		grid-area: current;
	}

	.pie__columns > .pie__assigned,
	.pie__columns > .pie__current {
		white-space: nowrap;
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

	// The heading keeps the regular color
	.pie__columns > span.pie__status {
		color: inherit;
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
			grid-template-columns: 28px 170px 150px 122px 130px 120px minmax(148px, 1fr);
			column-gap: 0;
			padding: 0;
		}

		> li > .pie__swatch {
			justify-self: center;
		}

		> li > .pie__name,
		> li > .pie__status,
		> li > .pie__drift,
		> li > .pie__assigned,
		> li > .pie__current,
		> li > .pie__edit,
		> li > .pie__fixed {
			align-self: stretch;
			display: flex;
			align-items: center;
			min-height: 45px;
			padding: 4px 8px;
		}

		> li > .pie__drift:not(.pie__key) {
			flex-direction: column;
			align-items: stretch;
			justify-content: center;
			padding: 4px 16px;
		}


		> li > .pie__key {
			flex-wrap: wrap;
			align-content: center;
			gap: 4px 10px;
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
			grid-template-columns: 36px minmax(0, 1fr) minmax(0, 1fr);
			grid-template-areas:
				"swatch name name"
				". target target"
				". assigned current"
				". status status"
				". drift drift";
		}

		.pie__legend--target > li.pie__columns {
			grid-template-areas:
				". name name"
				". target target"
				". assigned current"
				". drift drift";
		}

		.pie__legend--target > li > .pie__name,
		.pie__legend--target > li > .pie__status,
		.pie__legend--target > li > .pie__drift,
		.pie__legend--target > li > .pie__assigned,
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

		.pie__legend--target > li > .pie__assigned,
		.pie__legend--target > li > .pie__current {
			justify-content: flex-start;
		}
	}
</style>
