<template>
	<section>
		<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

		<div v-if="portfolioAssets.length === 0" class="hud-panel empty">
			<h3 class="hud-section-title">No holdings yet</h3>
			<p class="hud-muted mb-0">Add a stock or crypto above. Each holding gets a target share of the portfolio.</p>
		</div>

		<div v-else class="table-wrap">
			<table class="hud-table holdings">
				<thead>
					<tr>
						<th>Asset</th>
						<th>Sector</th>
						<th>Industry</th>
						<th class="num">Target</th>
						<th class="num">Balance</th>
						<template v-if="hasPriced">
							<th class="num">Price</th>
							<th class="num">Value</th>
							<th class="num" title="Share of total value">Actual Percent</th>
						</template>
						<th><span class="sr-only">Actions</span></th>
					</tr>
				</thead>

				<tbody>
					<template v-for="a in portfolioAssets" :key="a.id">
						<tr :class="{ 'is-editing': editingId === a.id }">
							<td>
								<RouterLink
									v-if="a.cik"
									:to="`/stock/${a.cik}`"
									class="asset"
								>
									<span v-if="a.symbol" class="hud-ticker">{{ a.symbol }}</span>
									<span class="asset__name">{{ a.name }}</span>
								</RouterLink>
								<RouterLink
									v-else
									:to="`/cryptocurrency/${a.coingecko_id}`"
									class="asset"
								>
									<span v-if="a.symbol" class="hud-ticker">{{ a.symbol.toUpperCase() }}</span>
									<span class="asset__name">{{ a.name }}</span>
								</RouterLink>
							</td>
							<td>
								<span>{{ a.effective_sector }}</span>
								<span v-if="a.sector_override" class="override" title="Sector override">override</span>
							</td>
							<td>
								<span>{{ a.effective_industry }}</span>
								<span v-if="a.industry_override" class="override" title="Industry override">override</span>
							</td>
							<td class="num hud-num target">{{ pct(a.percent_allocation) }}</td>
							<td class="num hud-num">{{ Number(a.balance).toLocaleString(undefined, { maximumFractionDigits: 8 }) }}</td>
							<template v-if="hasPriced">
								<td class="num hud-num">{{ a.price === null ? "—" : money(a.price) }}</td>
								<td class="num hud-num">{{ positionValue(a) === null ? "—" : money(positionValue(a)) }}</td>
								<td class="num hud-num actual">{{ actualPercent(a) === null ? "—" : pct(actualPercent(a)) }}</td>
							</template>
							<td class="actions">
								<VBtn
									:icon="editingId === a.id ? 'mdi-chevron-up' : 'mdi-pencil-outline'"
									size="small"
									variant="text"
									:aria-label="`Edit ${a.symbol ?? a.name}`"
									:aria-expanded="editingId === a.id"
									@click="toggleEdit(a)"
								/>
							</td>
						</tr>

						<tr v-if="editingId === a.id" class="edit-row">
							<td :colspan="hasPriced ? 9 : 6">
								<form class="edit" @submit.prevent="updatePorfolioAsset(a)" novalidate>
									<VTextField
										v-model="draft.percent_allocation"
										label="Target"
										suffix="%"
										type="number"
										step="any"
										density="compact"
										hide-details
										class="edit__field"
									/>
									<VTextField
										v-model="draft.balance"
										label="Balance"
										type="number"
										step="any"
										density="compact"
										hide-details
										class="edit__field"
									/>

									<VSelect
										v-model="draft.sector_override"
										:items="sectorOptions(a)"
										:disabled="Boolean(draft.industry_override)"
										:label="draft.industry_override ? 'Sector (set by industry)' : 'Sector'"
										density="compact"
										hide-details
										class="edit__sector"
									/>

									<VAutocomplete
										v-model="draft.industry_override"
										:items="industryOptions(a)"
										label="Industry"
										variant="outlined"
										density="compact"
										hide-details
										class="edit__sector"
									/>

									<VBtn type="submit" color="primary" variant="flat">Save</VBtn>
									<VBtn variant="text" @click="editingId = null">Cancel</VBtn>

									<VBtn
										variant="text"
										color="error"
										prepend-icon="mdi-trash-can-outline"
										class="edit__delete"
										@click="() => {
											confirmDeletePortfolioAsset = true;
											assetToDeleteId = a.id
										}"
									>
										Remove holding
									</VBtn>
								</form>
							</td>
						</tr>
					</template>
				</tbody>
			</table>
		</div>

		<p v-if="hasPriced && hasUnpriced" class="hud-muted note">
			Holdings without a price are left out of the total value and the actual percent.
		</p>
	</section>

	<ConfirmDialog
		v-model="confirmDeletePortfolioAsset"
		title="Remove this holding?"
		message="It is removed from the portfolio. You can add it again later."
		confirm-text="Remove holding"
		max-width="420"
		@confirm="onConfirmDeletePortfolioAsset"
		@cancel="confirmDeletePortfolioAsset = false"
	/>
</template>

<script setup>
	import { computed, onMounted, ref } from "vue";

	import { deletePosition, errorMessage, getIndustries, updatePosition } from "@/api";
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
	const editingId = ref(null);
	// An override is "" when the asset's own sector or industry is used
	const draft = ref({ percent_allocation: 0, balance: 0, sector_override: "", industry_override: "" });
	const industries = ref([]);

	// Deletion stuff
	const assetToDeleteId = ref(null);
	const confirmDeletePortfolioAsset = ref(false);

	const appStore = useAppStore();


	const money = (n) =>
	{
		return Number(n).toLocaleString(undefined, { style: "currency", currency: "USD" });
	};

	const pct = (n) =>
	{
		return `${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
	};

	/**
	* balance * price, or null when the asset has no price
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

		return value / props.totalPortfolioValue * 100;
	};

	const hasPriced = computed(() =>
	{
		return props.portfolioAssets.some((a) =>
		{
			return a.price !== null;
		});
	});

	const hasUnpriced = computed(() =>
	{
		return props.portfolioAssets.some((a) =>
		{
			return a.price === null;
		});
	});

	const sectorOptions = (a) =>
	{
		const names = new Set(appStore.sectors);

		// Keep the current override selectable even if the sector list failed to load
		if (a.sector_override) names.add(a.sector_override);

		return [
			{ title: `Default (${a.sector})`, value: "" },
			...[...names].sort().map((name) => ({ title: name, value: name })),
		];
	};

	const industryOptions = (a) =>
	{
		const names = new Set(industries.value);

		if (a.industry_override) names.add(a.industry_override);

		return [
			{ title: `Default (${a.industry})`, value: "" },
			...[...names].sort().map((name) => ({ title: name, value: name })),
		];
	};

	const toggleEdit = (a) =>
	{
		if (editingId.value === a.id)
		{
			editingId.value = null;

			return;
		}

		draft.value = {
			percent_allocation: Number(a.percent_allocation),
			balance: Number(a.balance),
			sector_override: a.sector_override ?? "",
			industry_override: a.industry_override ?? "",
		};
		editingId.value = a.id;
	};

	const onConfirmDeletePortfolioAsset = async () =>
	{
		if (!assetToDeleteId.value) return;

		await deletePortfolioAsset(assetToDeleteId.value);

		confirmDeletePortfolioAsset.value = false;

		assetToDeleteId.value = null;
		editingId.value = null;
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
			requestError.value = errorMessage(error, "Couldn't remove the holding.");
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
					balance: draft.value.balance,
					percent_allocation: draft.value.percent_allocation,
					// The industry decides the sector, so only one of the two is saved
					sector_override: draft.value.industry_override ? null : draft.value.sector_override || null,
					industry_override: draft.value.industry_override || null,
				}
			);
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Couldn't save the holding.");

			return;
		}

		editingId.value = null;

		emit("assets-changed");
	};

	onMounted(async () =>
	{
		try
		{
			industries.value = await getIndustries();
		}
		catch (error)
		{
			// The asset's own industry can still be picked
			console.warn(errorMessage(error, "Couldn't load the industry list."));
		}
	});
</script>

<style scoped lang="scss">
	.table-wrap {
		overflow-x: auto;
		border: 1px solid $grid;
		background: rgba($hull, 0.7);
		padding-top: 12px;
	}

	.holdings {
		min-width: 960px;
	}

	.asset {
		display: flex;
		align-items: baseline;
		gap: 10px;
		text-decoration: none;

		&:hover .asset__name {
			color: $lavender;
		}
	}

	.asset__name {
		color: $foam;
		max-width: 220px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.override {
		margin-left: 8px;
		font-size: 0.75rem;
		color: $amber;
		border: 1px solid rgba($amber, 0.5);
		padding: 1px 6px;
	}

	.target {
		color: $lavender;
	}

	.actual {
		color: $sonar;
	}

	.actions {
		width: 48px;
		text-align: right;
		padding-right: 4px !important;
	}

	tr.is-editing td {
		background: rgba($lavender, 0.06);
	}

	.edit-row td {
		background: rgba($lavender, 0.06);
		padding-top: 4px;
	}

	.edit {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
	}

	.edit__field {
		max-width: 160px;
	}

	.edit__sector {
		flex: 0 1 280px;
		min-width: 220px;
	}

	.edit__delete {
		margin-left: auto;
	}

	.note {
		font-size: 0.8125rem;
		margin-top: 12px;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
