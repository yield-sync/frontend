<template>
	<section>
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

		<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

		<ul v-if="rows.length" class="gauges">
			<li v-for="row in rows" :key="row.sector" class="gauge">
				<div class="gauge__head">
					<h3 class="gauge__sector">{{ row.sector }}</h3>
					<span class="gauge__status hud-num" :class="`is-${row.status}`">{{ row.statusText }}</span>
				</div>

				<div
					class="gauge__track"
					role="meter"
					aria-valuemin="0"
					aria-valuemax="100"
					:aria-valuenow="row.actual"
					:aria-label="row.ariaLabel"
				>
					<div class="gauge__fill" :style="{ width: `${row.fill}%` }"></div>
					<div
						v-if="row.over > 0"
						class="gauge__over"
						:style="{ left: `${row.target}%`, width: `${row.over}%` }"
					></div>
					<div
						v-if="row.under > 0"
						class="gauge__under"
						:style="{ left: `${row.actual}%`, width: `${row.under}%` }"
					></div>
					<div v-if="row.target !== null" class="gauge__target" :style="{ left: `${row.target}%` }"></div>
				</div>

				<div class="gauge__foot">
					<span class="hud-muted">
						Allocated <strong class="gauge__value hud-num">{{ format(row.actual) }}</strong>
					</span>

					<form class="gauge__edit" @submit.prevent="saveTarget(row.sector)" novalidate>
						<label class="hud-muted" :for="`target-${row.sector}`">Target</label>
						<input
							:id="`target-${row.sector}`"
							v-model="drafts[row.sector]"
							class="gauge__input hud-num"
							type="number"
							step="any"
							min="0"
							max="100"
							placeholder="—"
							@blur="drafts[row.sector] = clampDraft(drafts[row.sector])"
						/>
						<span class="hud-muted">%</span>

						<VBtn
							v-if="isDirty(row)"
							type="submit"
							size="small"
							color="primary"
							variant="flat"
							:loading="saving === row.sector"
						>
							Save
						</VBtn>
						<VBtn
							:style="{ visibility: row.target !== null ? 'visible' : 'hidden' }"
							icon="mdi-close"
							size="x-small"
							variant="text"
							:aria-label="`Remove ${row.sector} target`"
							title="Remove target"
							@click="removeTarget(row.sector)"
						/>
					</form>
				</div>
			</li>
		</ul>

		<div v-else class="hud-panel empty">
			<h3 class="hud-section-title">Nothing to compare yet</h3>
			<p class="hud-muted mb-0">Add holdings or set a sector target below to see how your portfolio lines up.</p>
		</div>

		<form class="add-target" @submit.prevent="createPortfolioAllocationSector" novalidate>
			<h3 class="hud-section-title add-target__title">Set a sector target</h3>

			<VSelect
				v-model="selectedSector"
				:items="availableSectors"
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

			<VBtn type="submit" color="primary" variant="flat" size="large" class="add-target__btn">
				Add target
			</VBtn>
		</form>
	</section>
</template>

<script setup>
	import { computed, ref, watch } from "vue";

	import { deleteSectorAllocation, errorMessage, setSectorAllocation } from "@/api";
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
	});

	const emit = defineEmits([
		"targets-changed",
	]);

	/** Drift within this many points counts as on target */
	const ON_TARGET_TOLERANCE = 1;

	const requestError = ref("");
	const saving = ref(null);

	// Editable target per sector, as typed
	const drafts = ref({
	});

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

	const clampDraft = (value) =>
	{
		return value === "" || value === null || value === undefined ? "" : clampPercent(value);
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
				statusText = `${drift.toFixed(2)} over`;
			}
			else if (drift !== null)
			{
				status = "under";
				statusText = `${Math.abs(drift).toFixed(2)} under`;
			}

			return {
				sector: s.sector,
				actual,
				target,
				status,
				statusText,
				fill: target === null ? actual : Math.min(actual, target),
				over: target === null ? 0 : Math.max(actual - target, 0),
				under: target === null ? 0 : Math.max(target - actual, 0),
				ariaLabel: `${s.sector}: ${format(actual)} allocated` + (target === null ? ", no target" : `, target ${format(target)}`),
			};
		});
	});

	const availableSectors = computed(() =>
	{
		const targeted = new Set(
			props.sectors.filter((s) =>
			{
				return s.target_percent !== null;
			}).map((s) =>
			{
				return s.sector;
			})
		);

		return (appStore.sectors || []).filter((s) =>
		{
			return !targeted.has(s);
		});
	});

	const isDirty = (row) =>
	{
		const draft = drafts.value[row.sector];

		if (draft === "" || draft === null || draft === undefined) return false;

		return row.target === null || Number(draft) !== row.target;
	};

	// Reset drafts whenever fresh data arrives
	watch(
		() =>
		{
			return props.sectors;
		},
		(sectors) =>
		{
			drafts.value = Object.fromEntries(
				sectors.map((s) =>
				{
					return [
						s.sector,
						s.target_percent === null ? "" : Number(s.target_percent),
					];
				})
			);
		},
		{ immediate: true }
	);

	const saveTarget = async (sector) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";
		saving.value = sector;

		try
		{
			await setSectorAllocation(props.portfolio_id, sector, drafts.value[sector]);

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't save the target.");
		}
		finally
		{
			saving.value = null;
		}
	};

	const removeTarget = async (sector) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await deleteSectorAllocation(props.portfolio_id, sector);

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

		try
		{
			await setSectorAllocation(props.portfolio_id, selectedSector.value, addSectorAllocation.value);

			selectedSector.value = null;

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't add the target.");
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

	// 0-100% track with quarter graticule
	.gauge__track {
		position: relative;
		height: 10px;
		background:
			linear-gradient(90deg, transparent calc(25% - 1px), rgba($fog, 0.35) calc(25% - 1px), rgba($fog, 0.35) 25%, transparent 25%),
			linear-gradient(90deg, transparent calc(50% - 1px), rgba($fog, 0.35) calc(50% - 1px), rgba($fog, 0.35) 50%, transparent 50%),
			linear-gradient(90deg, transparent calc(75% - 1px), rgba($fog, 0.35) calc(75% - 1px), rgba($fog, 0.35) 75%, transparent 75%),
			$hull-raised;
	}

	.gauge__fill,
	.gauge__over,
	.gauge__under {
		position: absolute;
		top: 0;
		bottom: 0;
		transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1), left 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.gauge__fill {
		left: 0;
		background: $sonar;
		box-shadow: 0 0 12px rgba($sonar, 0.45);
	}

	.gauge__over {
		background: $flare;
		box-shadow: 0 0 12px rgba($flare, 0.45);
	}

	.gauge__under {
		border: 1px dashed $amber;
		background: rgba($amber, 0.08);
	}

	.gauge__target {
		position: absolute;
		top: -6px;
		bottom: -6px;
		width: 2px;
		margin-left: -1px;
		background: $lavender;
		box-shadow: 0 0 8px $lavender;
		transition: left 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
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

	.gauge__edit {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 32px;
	}

	.gauge__input {
		width: 76px;
		padding: 4px 8px;
		text-align: right;
		color: $lavender;
		font-weight: 500;
		background: rgba($abyss, 0.6);
		border: 1px solid $grid;
		outline: none;

		&:focus {
			border-color: $lavender;
			box-shadow: 0 0 0 3px rgba($lavender, 0.18);
		}
	}

	.add-target {
		display: grid;
		grid-template-columns: 1fr 160px auto;
		gap: 12px;
		align-items: center;
		margin-top: 32px;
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
