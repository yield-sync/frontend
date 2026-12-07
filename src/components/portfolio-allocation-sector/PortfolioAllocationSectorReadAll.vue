<template>
	<VRow>
		<VCol v-if="loading" cols="12">
			<h3 class="text-center text-primary">Loading..</h3>
		</VCol>

		<VCol v-if="!loading && appStore.sectors" cols="12">
			<VRow class="my-2 mx-auto border border-success rounded-xl">
				<VCol cols="12">
					<h3 class="text-center text-success">Add Sector Allocation</h3>
				</VCol>

				<VCol cols="4">
					<VSelect
						v-model="selectedSector"
						label="Select Sector"
						density="compact"
						:items="appStore.sectors || []"
					/>
				</VCol>

				<VCol cols="4">
					<VTextField
						v-model="addSectorAllocation"
						@blur="addSectorAllocation = clampPercent(addSectorAllocation)"
						rounded="xl"
						label="Target %"
						variant="outlined"
						color="light"
						class="text-light"
						type="number"
						density="compact"
					>
						<template #prepend-inner>
							%
						</template>
					</VTextField>
				</VCol>

				<VCol cols="4">
					<VBtn
						color="success"
						rounded="xl"
						variant="outlined"
						icon="mdi-plus"
						:loading="loading"
						:disabled="loading"
						@click="createPortfolioAllocationSector"
						class="w-100"
						style="height: 40px;"
					>
						Add Sector
					</VBtn>
				</VCol>
			</VRow>
		</VCol>

		<VCol v-if="requestError" cols="12">
			<h3 class="text-center text-error">{{ requestError }}</h3>
		</VCol>

		<VCol cols="12" lg="6">
			<VRow class="mx-auto">
				<VCol cols="4">
					<h3>Sector</h3>
				</VCol>

				<VCol cols="2">
					<h3>Target Pct.</h3>
				</VCol>

				<VCol cols="2">
					<h3>Actual Pct.</h3>
				</VCol>

				<VCol cols="2">
					<h3>Difference</h3>
				</VCol>
			</VRow>

			<VRow v-for="sector, i in sectors" :key="sector.sector" class="mx-auto">
				<VCol cols="4">
					<h3 class="text-light text-uppercase">{{ sector.sector }}</h3>
				</VCol>

				<VCol cols="2">
					<VTextField
						v-model="sectors[i].percent_allocation"
						@blur="sectors[i].percent_allocation = clampPercent(sectors[i].percent_allocation)"
						label="Target %"
						variant="outlined"
						color="light"
						class="text-light"
						type="number"
						density="compact"
					>
						<template #prepend-inner>
							%
						</template>
					</VTextField>
				</VCol>

				<VCol cols="2">
					<h2
						:class="
							difference(
								actualPercent(sector.sector),
								sectors[i].percent_allocation
							) == 0 ? 'text-light' : 'text-error'
						"
					>
						{{ actualPercent(sector.sector) }}%
					</h2>
				</VCol>

				<VCol cols="2">
					<h2
						:class="
							difference(
								actualPercent(sector.sector),
								sectors[i].percent_allocation
							) == 0 ? 'text-light' : 'text-error'
						"
					>
						{{ difference(actualPercent(sector.sector), sectors[i].percent_allocation) }}%
					</h2>
				</VCol>

				<VCol cols="2">
					<VBtn
						@click="updatePortfolioAllocationSector(sector)"
						variant="flat"
						color="warning"
						class="w-100 rounded-xl"
					>
						Update
					</VBtn>
					<VBtn
						@click="removePortfolioAllocationSector(sector)"
						variant="outlined"
						color="error"
						size="small"
						class="w-100 mt-1 rounded-xl"
					>
						Remove
					</VBtn>
				</VCol>
			</VRow>
		</VCol>

		<VCol cols="12" lg="6">
			<h3 class="text-center">pie chart goes here</h3>
		</VCol>
	</VRow>
</template>

<script setup>
	import { ref, onMounted } from "vue";

	import {
		deleteSectorAllocation,
		errorMessage,
		listSectorAllocations,
		setSectorAllocation,
	} from "@/api";
	import useAppStore from "@/stores/App";


	const appStore = useAppStore();

	const props = defineProps({
		portfolio_id: [
			String,
			Number,
		],
		// { [sector]: actual % } from the portfolio detail
		sectorAllocations: {
			type: Object,
			default: () =>
			{
				return {
				};
			},
		},
	});

	const emit = defineEmits([
		"targets-changed",
	]);

	// UI
	const loading = ref(false);
	const requestError = ref("");
	// Targets: [{ sector, percent_allocation }]
	const sectors = ref([
	]);

	// Addition stuff
	const selectedSector = ref(null);
	const addSectorAllocation = ref(0);


	const clampPercent = (value) =>
	{
		const n = Number(value);

		if (Number.isNaN(n) || n < 0) return 0;

		return n > 100 ? 100 : n;
	};

	const actualPercent = (sector) =>
	{
		return Number(props.sectorAllocations?.[sector] ?? 0);
	};

	const difference = (actual, target) =>
	{
		if (actual === undefined || target === undefined) return 0;

		return Math.round((Number(target) - Number(actual)) * 100) / 100;
	};

	const getPortfolioAllocationSectors = async () =>
	{
		loading.value = true;

		try
		{
			sectors.value = await listSectorAllocations(props.portfolio_id);
		}
		finally
		{
			loading.value = false;
		}
	};

	const createPortfolioAllocationSector = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		if (!selectedSector.value)
		{
			requestError.value = "Select a sector first.";

			return;
		}

		try
		{
			await setSectorAllocation(props.portfolio_id, selectedSector.value, addSectorAllocation.value);

			await getPortfolioAllocationSectors();

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to add sector target.");
		}
	};

	const updatePortfolioAllocationSector = async (sector) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await setSectorAllocation(props.portfolio_id, sector.sector, sector.percent_allocation);

			await getPortfolioAllocationSectors();

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to update sector target.");
		}
	};

	const removePortfolioAllocationSector = async (sector) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await deleteSectorAllocation(props.portfolio_id, sector.sector);

			await getPortfolioAllocationSectors();

			emit("targets-changed");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to remove sector target.");
		}
	};

	onMounted(async () =>
	{
		if (!appStore.loggedIn) return;

		try
		{
			await getPortfolioAllocationSectors();
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to load sector targets.");
		}
	});
</script>
