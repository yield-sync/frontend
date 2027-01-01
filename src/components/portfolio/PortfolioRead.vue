<template>
	<div class="page">
		<p v-if="requestError" class="hud-alert mb-6" role="alert">{{ requestError }}</p>

		<div v-if="!portfolio && loading" class="hud-muted py-12 text-center">Loading portfolio…</div>

		<template v-if="portfolio">
			<PortfolioHeader
				:id="id"
				:portfolio="portfolio"
				:loading="loading"
				@confirm-delete="confirmDeletePortfolio = true"
				@update-name="onPortfolioNameUpdate"
			/>

			<dl class="readout">
				<div v-if="hasPricedHolding" class="readout__item">
					<dt>Total value</dt>
					<dd class="hud-num">{{ formatMoney(totalPortfolioValue) }}</dd>
				</div>
				<div class="readout__item">
					<dt>Holdings</dt>
					<dd class="hud-num">{{ portfolioAssets.length }}</dd>
				</div>
				<div class="readout__item">
					<dt>Allocated</dt>
					<dd class="hud-num">{{ formatPercent(totalAllocation) }}<span class="readout__of">/ 100%</span></dd>
				</div>
				<div class="readout__item">
					<dt>Sectors on target</dt>
					<dd class="hud-num">
						<template v-if="targetedSectors.length">
							{{ onTargetCount }}<span class="readout__of">of {{ targetedSectors.length }}</span>
						</template>
						<span v-else class="readout__of ml-0">No targets set</span>
					</dd>
				</div>
			</dl>

			<VTabs v-model="tab" class="hud-tabs mb-6" color="primary" density="comfortable">
				<VTab value="allocation">Allocation</VTab>
				<VTab value="holdings">Holdings</VTab>
			</VTabs>

			<VTabsWindow v-model="tab">
				<VTabsWindowItem value="allocation">
					<PortfolioAllocationSectorReadAll
						:portfolio_id="id"
						:sectors="sectors"
						:industries="industries"
						@targets-changed="getPortfolio"
					>
						<PortfolioPie
							v-if="portfolioAssets.length > 0"
							:portfolio-id="id"
							:positions="portfolioAssets"
							:sectors="sectors"
							:industries="industries"
							@targets-changed="getPortfolio"
						/>
					</PortfolioAllocationSectorReadAll>
				</VTabsWindowItem>

				<VTabsWindowItem value="holdings">
					<PortfolioAssetAddForm :id="id" @asset-added="getPortfolio"/>

					<PortfolioAssetsRead
						:portfolioId="id"
						:portfolioAssets="portfolioAssets"
						:totalPortfolioValue="totalPortfolioValue"
						@assets-changed="getPortfolio"
					/>
				</VTabsWindowItem>
			</VTabsWindow>
		</template>
	</div>

	<ConfirmDialog
		v-model="confirmDeletePortfolio"
		title="Delete this portfolio?"
		message="Its holdings and sector targets are deleted too. This can't be undone."
		confirm-text="Delete portfolio"
		max-width="420"
		@confirm="onConfirmDeletePortfolio"
		@cancel="confirmDeletePortfolio = false"
	/>
</template>

<script setup>
	import { computed, ref, onMounted } from "vue";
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
	import PortfolioPie from "./PortfolioPie.vue";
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
	const tab = ref("allocation");
	const loading = ref(false);
	const requestError = ref("");

	// Portfolio
	const portfolio = ref();
	const portfolioAssets = ref([
	]);
	// [{ sector, actual_percent, target_percent }] from the server
	const sectors = ref([
	]);
	// [{ industry, actual_percent, target_percent }]
	const industries = ref([
	]);
	const totalPortfolioValue = ref(0);

	// Deletion stuff
	const confirmDeletePortfolio = ref(false);


	/**
	* Sum of balance * price over the holdings that have a price
	*/
	const computePortfolioBalance = (assets) =>
	{
		let totalValue = 0;

		for (let i = 0; i < assets.length; i++)
		{
			if (assets[i].price !== null)
			{
				totalValue += Number(assets[i].balance) * Number(assets[i].price);
			}
		}

		return totalValue;
	};

	const hasPricedHolding = computed(() =>
	{
		return portfolioAssets.value.some((a) =>
		{
			return a.price !== null;
		});
	});

	/** Sector drift within this many points counts as on target */
	const ON_TARGET_TOLERANCE = 1;

	const totalAllocation = computed(() =>
	{
		return portfolioAssets.value.reduce((sum, a) =>
		{
			return sum + Number(a.percent_allocation);
		}, 0);
	});

	const targetedSectors = computed(() =>
	{
		return sectors.value.filter((s) =>
		{
			return s.target_percent !== null;
		});
	});

	const onTargetCount = computed(() =>
	{
		return targetedSectors.value.filter((s) =>
		{
			return Math.abs(Number(s.actual_percent) - Number(s.target_percent)) <= ON_TARGET_TOLERANCE;
		}).length;
	});

	const formatMoney = (value) =>
	{
		return Number(value).toLocaleString(undefined, { style: "currency", currency: "USD" });
	};

	const formatPercent = (value) =>
	{
		return `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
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
			// The page stays rendered while refreshing so open forms and tabs keep their state
			const detail = await apiGetPortfolio(props.id);

			portfolio.value = detail.portfolio;
			portfolioAssets.value = detail.positions;
			sectors.value = detail.sectors;
			industries.value = detail.industries ?? [];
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

<style scoped lang="scss">
	.page {
		max-width: $page-width;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.readout {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		border: 1px solid $grid;
		background: rgba($hull, 0.7);
		margin: 24px 0 32px;
	}

	.readout__item {
		padding: 16px 20px;

		& + & {
			border-left: 1px solid $grid;
		}

		dt {
			color: $fog;
			font-size: 0.8125rem;
			margin-bottom: 6px;
		}

		dd {
			font-family: $font-display;
			font-weight: 600;
			font-size: 1.5rem;
			color: $foam;
			margin: 0;
		}
	}

	.readout__of {
		color: $fog;
		font-family: $font-body;
		font-weight: 400;
		font-size: 0.875rem;
		margin-left: 6px;
	}

	@media (max-width: 760px) {
		.readout {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.readout__item:nth-child(3) {
			border-left: 0;
		}

		.readout__item:nth-child(n + 3) {
			border-top: 1px solid $grid;
		}
	}
</style>
