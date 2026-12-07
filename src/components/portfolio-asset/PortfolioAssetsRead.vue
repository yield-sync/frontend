<template>
	<h3 v-if="requestError" class="text-center text-error">{{ requestError }}</h3>

	<h3 v-if="portfolioAssets.length == 0" class="py-12 text-center text-light">No assets in portfolio</h3>

	<div
		v-if="portfolioAssets.length > 0"
		v-for="(a, i) in portfolioAssets"
		:key="a.id"
		id="asset-row"
		class="px-3 py-3 mb-3 rounded-xl border bg-dark"
	>
		<VRow id="asset-info">
			<VCol id="symbol-name-secotor-industry" cols="3">
				<h3 id="symbol-name-sector-industry" class="text-secondary">
					<span class="text-primary">
						[{{ a.symbol ?? "—" }}] {{ stringShortener(a.name, 35) }}
					</span>
				</h3>

				<h6 id="symbol-name-sector-industry" class="text-light">
					{{ stringShortener(`${a.sector} - ${a.industry}`, 100) }}
				</h6>

				<h6 v-if="a.sector_override" id="symbol-name-sector-industry" class="text-warning">
					Sector Override: {{ stringShortener(a.sector_override, 100) }}
				</h6>
			</VCol>

			<VCol id="asset-percent" cols="2">
				<h3 class="text-center text-light">Target %</h3>

				<VSheet color="dark-light" rounded="xl" class="mt-1">
					<h3 class="text-center text-primary">% {{ Number(a.percent_allocation) }}</h3>
				</VSheet>
			</VCol>

			<VCol id="asset-price" cols="2">
				<h3 class="text-center text-light">Balance</h3>

				<VSheet color="dark-light" rounded="xl" class="mt-1">
					<h3 class="text-center text-primary">{{ Number(a.balance) }}</h3>
				</VSheet>
			</VCol>

			<VCol id="asset-price" cols="2">
				<h3 class="text-center text-light">Total Value</h3>

				<VSheet color="dark-light" rounded="xl" class="mt-1">
					<h3 class="text-center text-primary">
						{{ positionValue(a) === null ? "N/A" : `$ ${positionValue(a).toFixed(2)}` }}
					</h3>
				</VSheet>
			</VCol>

			<VCol id="asset-percent" cols="2">
				<h3 class="text-center text-light">Actual %</h3>

				<VSheet color="dark-light" rounded="xl" class="mt-1">
					<h3 class="text-center text-primary">
						{{ actualPercent(a) === null ? "N/A" : `% ${actualPercent(a)}` }}
					</h3>
				</VSheet>
			</VCol>

			<VCol id="asset-percent" cols="1">
				<h3 class="text-center text-light">Settings</h3>

				<VBtn
					color="primary"
					:variant="visibleAssetSettings.has(a.id) ? 'flat': 'outlined'"
					@click="() => {
						if (visibleAssetSettings.has(a.id)) {
							visibleAssetSettings.delete(a.id)
						} else {
							visibleAssetSettings.add(a.id)
						}
					}"
					size="small"
					rounded
					class="w-100 mt-1"
				>
					{{ visibleAssetSettings.has(a.id) ? 'Hide' : 'Show' }}
				</VBtn>
			</VCol>
		</VRow>

		<VRow>
			<VCol v-if="visibleAssetSettings.has(a.id)" id="assets-settings" cols="12">
				<VRow id="asset-target-&-ownership-delete">
					<VCol cols="12" sm="3">
						<VBtn
							@click="() => {
								confirmDeletePortfolioAsset = true;
								assetToDeleteId = a.id
							}"
							variant="outlined"
							color="danger"
							rounded="xl"
							class="w-100"
						>
							✖ Delete
						</VBtn>
					</VCol>

					<VCol cols="12" sm="3">
						<VTextField
							v-model="a.percent_allocation"
							@blur="() => {
								if (a.percent_allocation < 0) a.percent_allocation = 0;
								if (a.percent_allocation > 100) a.percent_allocation = 100;
							}"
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

					<VCol cols="12" sm="3">
						<VTextField
							v-model="a.balance"
							rounded="xl"
							variant="outlined"
							label="Balance"
							color="light"
							class="text-light"
							type="number"
							density="compact"
						/>
					</VCol>

					<VCol cols="12" sm="3">
						<VBtn
							@click="updatePorfolioAsset(a) && visibleAssetSettings.delete(a.id)"
							variant="flat"
							rounded="xl"
							color="warning"
							class="w-100"
						>
							Update
						</VBtn>
					</VCol>
				</VRow>
			</VCol>
		</VRow>
	</div>

	<ConfirmDialog
		v-model="confirmDeletePortfolioAsset"
		title="Delete Asset?"
		message="This asset will be removed from the portfolio."
		confirm-text="Yes, Delete"
		max-width="400"
		color="dark"
		@confirm="onConfirmDeletePortfolioAsset"
		@cancel="confirmDeletePortfolioAsset = false"
	/>
</template>

<script setup>
	import { ref } from "vue";

	import { deletePosition, errorMessage, updatePosition } from "@/api";
	import useAppStore from "@/stores/App";
	import ConfirmDialog from "../portfolio/ConfirmDialog.vue";


	const props = defineProps({
		portfolioId: [
			String,
			Number,
		],
		portfolioAssets: [
			Object,
		],
		totalPortfolioValue: Number,
	});

	const emit = defineEmits([
		"assets-changed",
	]);

	// UI
	const requestError = ref("");
	const visibleAssetSettings = ref(new Set());

	// Deletion stuff
	const assetToDeleteId = ref(null);
	const confirmDeletePortfolioAsset = ref(false);

	const appStore = useAppStore();


	const stringShortener = (string, max = 10) =>
	{
		if (!string) return "";

		return string.length > max ? string.slice(0, max) + ".." : string;
	};

	/**
	* balance * price, or null when the asset has no price (cryptocurrencies)
	*/
	const positionValue = (a) =>
	{
		if (a.price === null || a.price === undefined) return null;

		return Number(a.balance) * Number(a.price);
	};

	const actualPercent = (a) =>
	{
		const value = positionValue(a);

		if (value === null || !props.totalPortfolioValue) return null;

		return Math.round(value / props.totalPortfolioValue * 10000) / 100;
	};

	const onConfirmDeletePortfolioAsset = async () =>
	{
		if (!assetToDeleteId.value) return;

		await deletePortfolioAsset(assetToDeleteId.value);

		confirmDeletePortfolioAsset.value = false;

		assetToDeleteId.value = null;
	};

	const deletePortfolioAsset = async (positionId) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await deletePosition(props.portfolioId, positionId);
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to delete asset.");
		}

		emit("assets-changed");
	};

	const updatePorfolioAsset = async (position) =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await updatePosition(
				props.portfolioId,
				position.id,
				{
					balance: position.balance,
					percent_allocation: position.percent_allocation,
				}
			);
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to update asset.");

			return;
		}

		emit("assets-changed");
	};
</script>
