<template>
	<div class="add">
		<VBtn
			v-if="!showAddAsset"
			color="primary"
			variant="outlined"
			prepend-icon="mdi-plus"
			@click="showAddAsset = true"
		>
			Add holding
		</VBtn>

		<form v-else id="add-asset" class="hud-panel hud-panel--accent add__panel" @submit.prevent="addPortfolioAsset" novalidate>
			<header class="add__head">
				<h2 class="hud-section-title mb-0">Add holding</h2>
				<VBtn icon="mdi-close" variant="text" size="small" aria-label="Close" @click="showAddAsset = false"/>
			</header>

			<div class="add__search">
				<div class="hud-seg" role="group" aria-label="Asset type">
					<button type="button" :aria-pressed="addAssetType === 0" @click="setType(0)">Stock</button>
					<button type="button" :aria-pressed="addAssetType === 1" @click="setType(1)">Crypto</button>
				</div>

				<VTextField
					v-model="symbol"
					@update:modelValue="fetchSuggestions"
					:label="addAssetType == 0 ? 'Stock ticker' : 'Crypto symbol'"
					prepend-inner-icon="mdi-magnify"
					density="compact"
					hide-details
					autocomplete="off"
					spellcheck="false"
				/>
			</div>

			<div class="add__results" role="listbox" :aria-label="addAssetType == 0 ? 'Stocks' : 'Cryptocurrencies'">
				<button
					v-for="(a, i) in queryResult"
					:key="suggestionKey(a)"
					type="button"
					role="option"
					:aria-selected="selectedSuggestionIndex === i"
					class="add__result"
					:class="{ 'is-selected': selectedSuggestionIndex === i }"
					@click="selectedSuggestionIndex = i"
				>
					<span class="hud-ticker">{{ addAssetType == 0 ? a.symbol : a.symbol.toUpperCase() }}</span>
					<span class="add__result-name">{{ a.name }}</span>
					<span class="hud-muted add__result-meta">{{ addAssetType == 0 ? a.exchange : a.id }}</span>
					<VIcon v-if="selectedSuggestionIndex === i" icon="mdi-check" size="small" color="primary"/>
				</button>

				<p v-if="queryResult.length === 0" class="hud-muted add__hint">
					{{ symbol ? "No matches yet. Keep typing." : "Search, then pick the asset to add." }}
				</p>
			</div>

			<div class="add__amounts">
				<VTextField
					v-model="percentAllocation"
					label="Target share"
					suffix="%"
					type="number"
					step="any"
					:min="0"
					:max="100"
					hide-details
					@blur="validateAllocation"
				/>
				<VTextField
					v-model="balance"
					label="Balance (units held)"
					type="number"
					step="any"
					:min="0"
					hide-details
				/>
				<VBtn
					type="submit"
					:disabled="selectedSuggestionIndex == -1"
					:loading="loading"
					color="primary"
					variant="flat"
					size="large"
					class="add__submit"
				>
					Add to portfolio
				</VBtn>
			</div>

			<p v-if="requestError" class="hud-alert mt-4 mb-0" role="alert">{{ requestError }}</p>
		</form>
	</div>
</template>

<script setup>
	import { ref } from "vue";

	import {
		addPosition,
		errorMessage,
		searchCryptocurrencies,
		searchStocks,
	} from "@/api";
	import useAppStore from "@/stores/App";


	const props = defineProps({
		id: [
			String,
			Number,
		]
	});

	const emit = defineEmits([
		"asset-added",
	]);

	const id = ref(props.id);

	// UI
	const loading = ref(false);
	const showAddAsset = ref(false);
	const requestError = ref("");

	// Add Portfolio Asset
	const addAssetType = ref(0);
	const symbol = ref("");
	const percentAllocation = ref(10);
	const balance = ref(0);
	const queryResult = ref([
	]);
	const selectedSuggestionIndex = ref(-1);

	// Only the newest search may update the list (typing fires several requests)
	let latestSearch = 0;

	const appStore = useAppStore();


	const suggestionKey = (a) =>
	{
		// Stock search returns one row per ticker, so a CIK can appear twice (BRK-A, BRK-B)
		return addAssetType.value == 0 ? `${a.cik}-${a.symbol}` : a.id;
	};

	const setType = (type) =>
	{
		addAssetType.value = type;

		fetchSuggestions();
	};

	const clearSearch = () =>
	{
		symbol.value = "";
		selectedSuggestionIndex.value = -1;
		queryResult.value = [
		];
		balance.value = 0;
	};

	const validateAllocation = () =>
	{
		if (percentAllocation.value < 0) percentAllocation.value = 0.00;
		if (percentAllocation.value > 100) percentAllocation.value = 100;
	};

	const addPortfolioAsset = async () =>
	{
		if (!appStore.loggedIn) return;

		if (selectedSuggestionIndex.value === -1)
		{
			requestError.value = "No selection made!";

			return;
		}

		requestError.value = "";
		loading.value = true;

		try
		{
			const selected = queryResult.value[selectedSuggestionIndex.value];

			const identifier = addAssetType.value == 0 ? {
				cik: selected.cik,
			} : {
				coingecko_id: selected.id,
			};

			await addPosition(
				props.id,
				{
					...identifier,
					percent_allocation: percentAllocation.value,
					balance: balance.value,
				}
			);

			clearSearch();

			emit("asset-added");
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to add asset.");
		}
		finally
		{
			loading.value = false;
		}
	};

	const fetchSuggestions = async () =>
	{
		selectedSuggestionIndex.value = -1;

		const query = (symbol.value ?? "").trim();

		if (!query)
		{
			queryResult.value = [
			];

			return;
		}

		const search = ++latestSearch;

		try
		{
			const results = addAssetType.value == 0 ? await searchStocks(query) : await searchCryptocurrencies(query);

			if (search === latestSearch)
			{
				queryResult.value = results;
			}
		}
		catch (err)
		{
			console.error("Error fetching suggestions:", err);

			if (search === latestSearch)
			{
				queryResult.value = [
				];
			}
		}
	};
</script>

<style scoped lang="scss">
	.add {
		margin-bottom: 20px;
	}

	.add__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;
	}

	.add__search {
		display: flex;
		gap: 0;

		.hud-seg {
			border-right: 0;
		}

		.v-text-field {
			flex: 1;
		}
	}

	.add__results {
		height: 196px;
		overflow-y: auto;
		margin: 12px 0 16px;
		border: 1px solid $grid;
		background: rgba($abyss, 0.5);
	}

	.add__result {
		display: grid;
		grid-template-columns: 84px 1fr auto 20px;
		gap: 12px;
		align-items: center;
		width: 100%;
		padding: 10px 14px;
		text-align: left;
		background: transparent;
		border: 0;
		border-left: 2px solid transparent;
		color: $foam;
		font: inherit;
		cursor: pointer;

		& + & {
			border-top: 1px solid rgba($grid, 0.6);
		}

		&:hover {
			background: rgba($hull-raised, 0.8);
		}

		&.is-selected {
			background: rgba($lavender, 0.12);
			border-left-color: $lavender;
		}

		&:focus-visible {
			outline: 2px solid $lavender;
			outline-offset: -2px;
		}
	}

	.add__result-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.add__result-meta {
		font-size: 0.8125rem;
	}

	.add__hint {
		padding: 16px 14px;
		margin: 0;
		font-size: 0.9rem;
	}

	.add__amounts {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		gap: 12px;
		align-items: center;
	}

	.add__submit {
		height: 48px !important;
	}

	@media (max-width: 640px) {
		.add__amounts {
			grid-template-columns: 1fr 1fr;
		}

		.add__submit {
			grid-column: 1 / -1;
		}
	}
</style>
