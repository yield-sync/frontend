<template>
	<div class="page">
		<h1 class="title">Crypto matching “{{ props.query }}”</h1>
		<p v-if="!fallbackNotice" class="hud-muted sub">
			{{ appStore.loggedIn ? "Includes new matches pulled from CoinGecko." : "Showing saved coins only. Log in to search CoinGecko too." }}
		</p>

		<div v-if="loading" class="hud-muted py-8">Searching…</div>

		<p v-if="requestError" class="hud-alert" role="alert">{{ requestError }}</p>
		<p v-if="fallbackNotice" class="hud-alert mb-4" role="status">{{ fallbackNotice }}</p>

		<nav v-if="queryResult && queryResult.length" class="hud-panel hud-panel--flat results" aria-label="Results">
			<RouterLink
				v-for="q in queryResult"
				:key="q.id"
				:to="`/cryptocurrency/${q.id}`"
				class="results__row"
			>
				<span class="hud-ticker">{{ q.symbol.toUpperCase() }}</span>
				<span class="results__name">{{ q.name }}</span>
				<span class="hud-muted results__id">{{ q.id }}</span>
				<VIcon icon="mdi-chevron-right" class="hud-muted"/>
			</RouterLink>
		</nav>

		<div v-else-if="queryResult && !loading" class="hud-panel">
			<h2 class="hud-section-title">No matches</h2>
			<p class="hud-muted mb-0">Try the coin's symbol (like eth) or its full name.</p>
		</div>
	</div>
</template>

<script setup>
	import {
		ref, onMounted, watch 
	} from "vue";

	import {
		errorMessage,
		searchCryptocurrencies,
		searchCryptocurrenciesExternal,
	} from "@/api";
	import useAppStore from "@/stores/App";


	const appStore = useAppStore();

	const props = defineProps({
		query: [
			String,
			Number,
		]
	});

	const queryResult = ref();
	const requestError = ref("");
	const loading = ref(false);
	const fallbackNotice = ref("");

	const search = async () =>
	{
		loading.value = true;

		try
		{
			// Logged in: pull matches from CoinGecko into the database first. Otherwise search what is stored.
			if (appStore.loggedIn)
			{
				try
				{
					queryResult.value = (await searchCryptocurrenciesExternal(String(props.query))).cryptocurrencies;
				}
				catch (error)
				{
					// CoinGecko unreachable or rate limited: show saved coins instead of nothing
					queryResult.value = await searchCryptocurrencies(String(props.query));
					fallbackNotice.value = `${errorMessage(error, "CoinGecko is unavailable.")} Showing saved coins only.`;
				}
			}
			else
			{
				queryResult.value = await searchCryptocurrencies(String(props.query));
			}
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Search failed.");
		}

		loading.value = false;
	};


	onMounted(async () =>
	{
		requestError.value = null;
		queryResult.value = null;

		await search();
	});

	// 🔁 Watch props.query change
	watch(
		() =>
		{
			return props.query;
		},
		async () =>
		{
			requestError.value = null;
			queryResult.value = null;

			await search();
		}
	);
</script>

<style scoped lang="scss">
	.page {
		max-width: $page-width;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.title {
		font-size: 1.75rem;
		font-weight: 600;
		margin-bottom: 6px;
	}

	.sub {
		margin-bottom: 24px;
	}

	.results__row {
		display: grid;
		grid-template-columns: 96px 1fr auto auto;
		gap: 16px;
		align-items: center;
		padding: 16px 20px;
		color: $foam;
		text-decoration: none;
		border-left: 2px solid transparent;

		& + & {
			border-top: 1px solid $grid;
		}

		&:hover,
		&:focus-visible {
			background: rgba($lavender, 0.08);
			border-left-color: $lavender;
		}
	}

	.results__name {
		font-weight: 500;
	}

	.results__id {
		font-size: 0.8125rem;
	}
</style>
