<template>
	<section>
		<form class="add-target" @submit.prevent="createPortfolioAllocationSector" novalidate>
			<h3 class="hud-section-title add-target__title">Set or update a sector target</h3>

			<VSelect
				v-model="selectedSector"
				:items="sectorOptions"
				label="Sector"
				hide-details
				class="add-target__sector"
			/>

			<VTextField
				v-model="addSectorAllocation"
				label="Target"
				suffix="%"
				type="number"
				step="any"
				hide-details
				class="add-target__pct"
				@blur="addSectorAllocation = clampPercent(addSectorAllocation)"
			/>

			<VBtn type="submit" color="primary" variant="flat" size="large" class="add-target__btn" :loading="saving">
				{{ selectedTarget === null ? "Add target" : "Update target" }}
			</VBtn>

			<VBtn
				v-if="selectedTarget !== null"
				variant="text"
				size="large"
				class="add-target__btn"
				@click="removeTarget"
			>
				Remove
			</VBtn>
		</form>

		<form class="add-target" @submit.prevent="saveIndustryTarget" novalidate>
			<h3 class="hud-section-title add-target__title">Set or update an industry target (optional)</h3>

			<VAutocomplete
				v-model="selectedIndustry"
				variant="outlined"
				:items="industryOptions"
				label="Industry"
				hide-details
				class="add-target__industry"
			/>

			<VTextField
				v-model="industryPercent"
				label="Target"
				suffix="%"
				type="number"
				step="any"
				hide-details
				class="add-target__pct"
				@blur="industryPercent = clampPercent(industryPercent)"
			/>

			<VBtn
				type="submit"
				color="primary"
				variant="flat"
				size="large"
				class="add-target__btn"
				:loading="savingIndustry"
			>
				{{ selectedIndustryTarget === null ? "Add target" : "Update target" }}
			</VBtn>

			<VBtn
				v-if="selectedIndustryTarget !== null"
				variant="text"
				size="large"
				class="add-target__btn"
				@click="removeIndustryTarget"
			>
				Remove
			</VBtn>
		</form>

		<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

		<slot/>

		<header class="drift-head">
			<div>
				<h2 class="hud-section-title">Sector drift</h2>
				<p class="hud-section-sub mb-0">Your holdings' target shares added up per sector, against the target for that sector.</p>
			</div>

			<ul class="legend" aria-label="Legend">
				<li><span class="legend__swatch legend__swatch--actual"></span>Allocated</li>
				<li><span class="legend__swatch legend__swatch--target"></span>Target</li>
				<li><span class="legend__swatch legend__swatch--over"></span>Over</li>
				<li><span class="legend__swatch legend__swatch--under"></span>Under</li>
			</ul>
		</header>

		<ul v-if="rows.length" class="gauges">
			<li v-for="row in rows" :key="row.sector" class="gauge">
				<div class="gauge__head">
					<h3 class="gauge__sector">{{ row.sector }}</h3>
					<span class="gauge__status hud-num" :class="`is-${row.status}`">{{ row.statusText }}</span>
				</div>

				<DriftGauge :allocated="row.actual" :target="row.target" :label="row.ariaLabel"/>

				<div class="gauge__foot">
					<span class="hud-muted">
						Allocated <strong class="gauge__value hud-num">{{ format(row.actual) }}</strong>
					</span>

					<span class="hud-muted">
						Target <strong class="gauge__value hud-num">{{ row.target === null ? "—" : format(row.target) }}</strong>
					</span>
				</div>
			</li>
		</ul>

		<div v-else class="hud-panel empty">
			<h3 class="hud-section-title">Nothing to compare yet</h3>
			<p class="hud-muted mb-0">Add holdings or set a sector target above to see how your portfolio lines up.</p>
		</div>
	</section>
</template>

<script setup>
	import { computed, onMounted, ref, watch } from "vue";

	import {
		deleteIndustryAllocation,
		deleteSectorAllocation,
		errorMessage,
		getIndustries,
		setIndustryAllocation,
		setSectorAllocation,
	} from "@/api";
	import DriftGauge from "@/components/DriftGauge.vue";
	import useAppStore from "@/stores/App";


	const appStore = useAppStore();

	const props = defineProps({
		portfolio_id: [
			String,
			Number,
		],
		// [{ sector, actual_percent, target_percent }] from the portfolio detail
		sectors: {
			type: Array,
			default: () =>
			{
				return [
				];
			},
		},
		// [{ industry, actual_percent, target_percent }] from the portfolio detail
		industries: {
			type: Array,
			default: () =>
			{
				return [
				];
			},
		},
	});

	const emit = defineEmits([
		"targets-changed",
	]);

	/** Drift within this many points counts as on target */
	const ON_TARGET_TOLERANCE = 1;

	const requestError = ref("");
	const saving = ref(false);

	const selectedSector = ref(null);
	const addSectorAllocation = ref(10);


	const format = (n) =>
	{
		return `${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
	};

	const clampPercent = (value) =>
	{
		const n = Number(value);

		if (Number.isNaN(n) || n < 0) return 0;

		return n > 100 ? 100 : n;
	};

	const rows = computed(() =>
	{
		return props.sectors.map((s) =>
		{
			const actual = Math.min(Number(s.actual_percent), 100);
			const target = s.target_percent === null ? null : Number(s.target_percent);
			const drift = target === null ? null : Math.round((actual - target) * 100) / 100;

			let status = "none";
			let statusText = "No target";

			if (drift !== null && Math.abs(drift) <= ON_TARGET_TOLERANCE)
			{
				status = "ok";
				statusText = "On target";
			}
			else if (drift !== null && drift > 0)
			{
				status = "over";
				statusText = `${drift.toFixed(2)}% over`;
			}
			else if (drift !== null)
			{
				status = "under";
				statusText = `${Math.abs(drift).toFixed(2)}% under`;
			}

			return {
				sector: s.sector,
				actual,
				target,
				status,
				statusText,
				ariaLabel: `${s.sector}: ${format(actual)} allocated` + (target === null ? ", no target" : `, target ${format(target)}`),
			};
		});
	});

	/** Every sector, including any held or targeted one the shared list doesn't have */
	const sectorOptions = computed(() =>
	{
		return [
			...new Set([
				...(appStore.sectors || []),
				...props.sectors.map((s) => s.sector),
			]),
		];
	});

	/** The picked sector's saved target, or null when it has none */
	const selectedTarget = computed(() =>
	{
		const found = props.sectors.find((s) => s.sector === selectedSector.value);

		return found && found.target_percent !== null ? Number(found.target_percent) : null;
	});

	// Start from the saved target, so updating means changing the number shown
	watch([selectedSector, selectedTarget], () =>
	{
		addSectorAllocation.value = selectedTarget.value ?? 10;
	});

	const allIndustries = ref([
	]);
	const selectedIndustry = ref(null);
	const industryPercent = ref(10);
	const savingIndustry = ref(false);

	/** Every industry, including any held or targeted one the fetched list doesn't have */
	const industryOptions = computed(() =>
	{
		return [
			...new Set([
				...allIndustries.value,
				...props.industries.map((i) => i.industry),
			]),
		];
	});

	const selectedIndustryTarget = computed(() =>
	{
		const found = props.industries.find((i) => i.industry === selectedIndustry.value);

		return found && found.target_percent !== null ? Number(found.target_percent) : null;
	});

	watch([selectedIndustry, selectedIndustryTarget], () =>
	{
		industryPercent.value = selectedIndustryTarget.value ?? 10;
	});

	onMounted(async () =>
	{
		try
		{
			allIndustries.value = await getIndustries();
		}
		catch (error)
		{
			// The industries already in the portfolio can still be picked
			console.warn(errorMessage(error, "Couldn't load the industry list."));
		}
	});

	const saveIndustryTarget = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		if (!selectedIndustry.value)
		{
			requestError.value = "Choose an industry first.";

			return;
		}

		savingIndustry.value = true;

		try
		{
			await setIndustryAllocation(props.portfolio_id, selectedIndustry.value, industryPercent.value);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't save the target.");
		}
		finally
		{
			savingIndustry.value = false;
		}
	};

	const removeIndustryTarget = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await deleteIndustryAllocation(props.portfolio_id, selectedIndustry.value);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't remove the target.");
		}
	};

	const removeTarget = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await deleteSectorAllocation(props.portfolio_id, selectedSector.value);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't remove the target.");
		}
	};

	const createPortfolioAllocationSector = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		if (!selectedSector.value)
		{
			requestError.value = "Choose a sector first.";

			return;
		}

		saving.value = true;

		try
		{
			await setSectorAllocation(props.portfolio_id, selectedSector.value, addSectorAllocation.value);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't save the target.");
		}
		finally
		{
			saving.value = false;
		}
	};
</script>

<style scoped lang="scss">
	.drift-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 24px;
		flex-wrap: wrap;
		margin-bottom: 20px;
	}

	.legend {
		display: flex;
		gap: 16px;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.8125rem;
		color: $fog;

		li {
			display: flex;
			align-items: center;
			gap: 6px;
		}
	}

	.legend__swatch {
		display: inline-block;
		width: 14px;
		height: 8px;

		&--actual { background: $sonar; }
		&--target { width: 2px; height: 14px; background: $lavender; box-shadow: 0 0 6px $lavender; }
		&--over { background: $flare; }
		&--under { border: 1px dashed $amber; }
	}

	.gauges {
		list-style: none;
		padding: 0;
		margin: 0;
		border-top: 1px solid $grid;
	}

	.gauge {
		padding: 20px 0;
		border-bottom: 1px solid $grid;
	}

	.gauge__head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 10px;
	}

	.gauge__sector {
		font-size: 1.0625rem;
		font-weight: 600;
		margin: 0;
	}

	.gauge__status {
		font-family: $font-display;
		font-weight: 600;
		font-size: 0.9375rem;

		&.is-ok { color: $mint; }
		&.is-over { color: $flare; }
		&.is-under { color: $amber; }
		&.is-none { color: $fog; font-weight: 500; }
	}

	.gauge__foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		margin-top: 12px;
		font-size: 0.875rem;
	}

	.gauge__value {
		color: $sonar;
		font-weight: 500;
		margin-left: 4px;
	}

	.add-target {
		display: grid;
		grid-template-columns: 1fr 160px auto auto;
		gap: 12px;
		align-items: center;
		margin-bottom: 16px;
		padding: 20px;
		border: 1px dashed $grid;
	}

	.add-target__title {
		grid-column: 1 / -1;
		margin-bottom: 0;
	}

	.add-target__btn {
		height: 48px !important;
	}

	@media (max-width: 640px) {
		.add-target {
			grid-template-columns: 1fr 1fr;
		}

		.add-target__btn {
			grid-column: 1 / -1;
		}

		.gauge__foot {
			flex-wrap: wrap;
		}
	}
</style>
