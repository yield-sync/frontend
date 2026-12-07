<template>
	<VContainer>
		<h3 v-if="loading" class="text-center text-primary">Loading..</h3>

		<h3 v-if="requestError" class="text-center text-error">{{ requestError }}</h3>

		<VCard v-if="portfolio && !loading" color="dark-light" elevation="0" rounded="xl">
			<VCardText>
				<PortfolioHeader
					:id="id"
					:portfolio="portfolio"
					:loading="loading"
					@confirm-delete="confirmDeletePortfolio = true"
					@update-name="onPortfolioNameUpdate"
				/>


				<VRow class="mb-5">
					<VCol cols="3">
						<div class="w-100 mb-5 px-3 py-1 text-center bg-green rounded-xl" style="display: inline-block;">
							<h3 class="mx-0 my-0 text-white">
								Total Value: $ {{ Number(totalPortfolioValue).toFixed(2) }}
							</h3>
						</div>
					</VCol>

					<VCol cols="6" class="text-center">
						<VTabs
							v-model="tab"
							align-tabs="center"
							bg-color="dark-light"
							stacked
							grow
							fixed-tabs
							class="mx-auto mb-5 rounded-xl border border-light"
						>
							<VTab value="tab-1" color="primary">
								<VIcon icon="mdi-chart-donut" class="mb-2"/>
								Sector
							</VTab>

							<VTab value="tab-2" color="primary">
								<VIcon icon="mdi-format-list-bulleted" class="mb-2"/>
								Assets
							</VTab>

							<VTab value="tab-3" color="primary">
								<VIcon icon="mdi-chart-pie" class="mb-2"/>
								Chart
							</VTab>
						</VTabs>
					</VCol>

					<VCol cols="3" class="text-center"/>
				</VRow>

				<VTabsWindow v-model="tab" class="elevation-0 mx-auto">
					<VTabsWindowItem value="tab-1">
						<div>
							<h2 class="text-center text-light">Set Sector Allocation</h2>

							<PortfolioAllocationSectorReadAll
								:portfolio_id="id"
								:sectorAllocations="sectorAllocations"
								@targets-changed="getPortfolio"
							/>
						</div>
					</VTabsWindowItem>
					<VTabsWindowItem value="tab-2">
						<div>
							<PortfolioAssetAddForm :id="id" @asset-added="getPortfolio"/>

							<PortfolioAssetsRead
								:portfolioId="id"
								:portfolioAssets="portfolioAssets"
								:totalPortfolioValue="totalPortfolioValue"
								@assets-changed="getPortfolio"
							/>
						</div>
					</VTabsWindowItem>
					<VTabsWindowItem value="tab-3">
						<div>
							<!-- Placeholder for future chart implementation -->
							<h3 class="text-center text-light">Chart will be implemented soon.</h3>
						</div>
					</VTabsWindowItem>
				</VTabsWindow>
			</VCardText>
		</VCard>
	</VContainer>

	<!-- Confirm delete portfolio -->
	<ConfirmDialog
		v-model="confirmDeletePortfolio"
		title="Delete Portfolio?"
		message="This action cannot be undone."
		confirm-text="Yes, Delete"
		max-width="400"
		color="dark"
		@confirm="onConfirmDeletePortfolio"
		@cancel="confirmDeletePortfolio = false"
	/>
</template>

<script setup>
	import { ref, onMounted } from "vue";
	import { useRouter } from "vue-router";

	import {
		deletePortfolio as apiDeletePortfolio,
		errorMessage,
		getPortfolio as apiGetPortfolio,
		renamePortfolio,
	} from "@/api";
	import useAppStore from "@/stores/App";
	import PortfolioAllocationSectorReadAll from "../portfolio-allocation-sector/PortfolioAllocationSectorReadAll.vue";
	import PortfolioAssetsRead from "../portfolio-asset/PortfolioAssetsRead.vue";
	import PortfolioAssetAddForm from "../portfolio-asset/PortfolioAssetAddForm.vue";
	import PortfolioHeader from "./PortfolioHeader.vue";
	import ConfirmDialog from "./ConfirmDialog.vue";


	const router = useRouter();
	const appStore = useAppStore();

	const props = defineProps({
		id: [
			String,
			Number,
		]
	});

	const id = ref(props.id);

	// UI
	const tab = ref(appStore.loggedIn ? "tab-1" : "tab-2");
	const loading = ref(false);
	const requestError = ref("");

	// Portfolio
	const portfolio = ref();
	const portfolioAssets = ref([
	]);
	// { [sector]: actual % } built from the server's sector summary
	const sectorAllocations = ref({
	});
	const totalPortfolioValue = ref(0);

	// Deletion stuff
	const confirmDeletePortfolio = ref(false);


	/**
	* Sum of balance * price. Cryptocurrency positions have no price yet and count as 0.
	*/
	const computePortfolioBalance = (assets) =>
	{
		let totalValue = 0;

		for (let i = 0; i < assets.length; i++)
		{
			totalValue += Number(assets[i].balance) * Number(assets[i].price ?? 0);
		}

		return totalValue;
	};

	const onConfirmDeletePortfolio = async () =>
	{
		confirmDeletePortfolio.value = false;

		await deletePortfolio();
	};

	const getPortfolio = async () =>
	{
		loading.value = true;

		try
		{
			const detail = await apiGetPortfolio(props.id);

			portfolio.value = detail.portfolio;
			portfolioAssets.value = detail.positions;
			sectorAllocations.value = Object.fromEntries(
				detail.sectors.map((s) =>
				{
					return [
						s.sector,
						Number(s.actual_percent),
					];
				})
			);
			totalPortfolioValue.value = computePortfolioBalance(portfolioAssets.value);
			requestError.value = "";
		}
		finally
		{
			loading.value = false;
		}
	};

	const onPortfolioNameUpdate = async (newName) =>
	{
		loading.value = true;

		try
		{
			await renamePortfolio(props.id, newName);

			requestError.value = "";

			await getPortfolio();
			await appStore.getPortfolios();
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to rename portfolio.");
		}
		finally
		{
			loading.value = false;
		}
	};

	const deletePortfolio = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";

		try
		{
			await apiDeletePortfolio(props.id);

			await appStore.getPortfolios();

			router.push("/");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to delete portfolio.");
		}
	};

	onMounted(async () =>
	{
		if (!appStore.loggedIn) return;

		try
		{
			await getPortfolio();
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to load portfolio.");
		}
	});
</script>
