<template>
	<section>
		<PortfolioPie
			:portfolio-id="portfolio_id"
			:positions="positions"
			:sectors="sectors"
			:industries="industries"
			@targets-changed="emit('targets-changed')"
		>
			<template #form="{ view }">
				<form
					v-if="view === 'sector'"
					class="add-target"
					@submit.prevent="createPortfolioAllocationSector"
					novalidate
				>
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

				<form v-if="view === 'industry'" class="add-target" @submit.prevent="saveIndustryTarget" novalidate>
					<h3 class="hud-section-title add-target__title">Set or update an industry target (% of the sector, optional)</h3>

					<VSelect
						v-model="selectedIndustrySector"
						:items="sectorOptions"
						label="Sector"
						hide-details
						class="add-target__sector"
					/>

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
			</template>
		</PortfolioPie>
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
	import PortfolioPie from "@/components/portfolio/PortfolioPie.vue";
	import useAppStore from "@/stores/App";


	const appStore = useAppStore();

	const props = defineProps({
		portfolio_id: [
			String,
			Number,
		],
		positions: {
			type: Array,
			default: () =>
			{
				return [
				];
			},
		},
		// [{ sector, actual_percent, target_percent }] from the portfolio detail
		sectors: {
			type: Array,
			default: () =>
			{
				return [
				];
			},
		},
		// [{ industry, sector, actual_percent, target_percent }] from the portfolio detail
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

	const requestError = ref("");
	const saving = ref(false);

	const selectedSector = ref(null);
	const addSectorAllocation = ref(10);


	const clampPercent = (value) =>
	{
		const n = Number(value);

		if (Number.isNaN(n) || n < 0) return 0;

		return n > 100 ? 100 : n;
	};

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
	const selectedIndustrySector = ref(null);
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
		const found = props.industries.find(
			(i) => i.sector === selectedIndustrySector.value && i.industry === selectedIndustry.value
		);

		return found && found.target_percent !== null ? Number(found.target_percent) : null;
	});

	watch([selectedIndustrySector, selectedIndustry, selectedIndustryTarget], () =>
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

		if (!selectedIndustrySector.value || !selectedIndustry.value)
		{
			requestError.value = "Choose a sector and an industry first.";

			return;
		}

		savingIndustry.value = true;

		try
		{
			await setIndustryAllocation(
				props.portfolio_id,
				selectedIndustrySector.value,
				selectedIndustry.value,
				industryPercent.value
			);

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
			await deleteIndustryAllocation(
				props.portfolio_id,
				selectedIndustrySector.value,
				selectedIndustry.value
			);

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
	}
</style>
