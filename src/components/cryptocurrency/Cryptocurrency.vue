<template>
	<div class="page">
		<div v-if="loading" class="hud-muted py-12 text-center">Loading…</div>

		<p v-else-if="!cryptocurrencyProfileResult" class="hud-alert" role="alert">
			{{ requestError || "Cryptocurrency not found." }}
		</p>

		<template v-else>
			<header class="quote">
				<div class="hud-ticker quote__ticker">{{ cryptocurrencyProfileResult.symbol.toUpperCase() }}</div>
				<h1 class="quote__name">{{ cryptocurrencyProfileResult.name }}</h1>
				<ul class="quote__facts hud-muted">
					<li>{{ cryptocurrencyProfileResult.sector }}</li>
					<li>{{ cryptocurrencyProfileResult.industry }}</li>
				</ul>
				<WatchButton :asset="{ coingecko_id: cryptocurrencyProfileResult.id }"/>
			</header>

			<StockChart
				v-if="appStore.loggedIn"
				:key="cryptocurrencyProfileResult.id"
				class="mb-6"
				:coingeckoId="cryptocurrencyProfileResult.id"
			/>
			<p v-else class="hud-muted mb-6">Log in to see the price chart.</p>

			<section class="hud-panel">
				<dl class="profile">
					<dt>CoinGecko ID</dt>
					<dd class="hud-num">{{ cryptocurrencyProfileResult.id }}</dd>
					<dt>Symbol</dt>
					<dd class="hud-num">{{ cryptocurrencyProfileResult.symbol }}</dd>
					<dt>Last updated</dt>
					<dd class="hud-num">{{ new Date(cryptocurrencyProfileResult.updated_at).toLocaleString() }}</dd>
				</dl>
				<a
					class="external"
					:href="`https://www.coingecko.com/en/coins/${cryptocurrencyProfileResult.id}`"
					target="_blank"
					rel="noopener"
				>
					View on CoinGecko
					<VIcon icon="mdi-open-in-new" size="x-small"/>
				</a>
			</section>
		</template>
	</div>
</template>

<script setup>
	import {
		ref, onMounted, watch 
	} from "vue";
	import { useRoute } from "vue-router";
	import { errorMessage, getCryptocurrency } from "@/api";
	import StockChart from "@/components/stock/StockChart.vue";
	import WatchButton from "@/components/watchlist/WatchButton.vue";
	import useAppStore from "@/stores/App";

	const route = useRoute();
	const appStore = useAppStore();


	const props = defineProps({
		symbol: [
			String,
			Number,
		]
	});

	const symbol = ref(props.symbol);
	const cryptocurrencyProfileResult = ref();
	const requestError = ref("");
	const loading = ref(true);


	const search = async () =>
	{
		loading.value = true;

		try
		{
			cryptocurrencyProfileResult.value = await getCryptocurrency(String(symbol.value));
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to load cryptocurrency.");
		}

		loading.value = false;
	};

	onMounted(async () =>
	{
		requestError.value = null;
		cryptocurrencyProfileResult.value = null;

		await search();
	});

	// 🔁 Watch route change
	watch(
		() =>
		{
			return route.params.symbol;
		},
		async (newSymbol) =>
		{
			symbol.value = newSymbol;

			requestError.value = null;
			cryptocurrencyProfileResult.value = null;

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

	.quote {
		margin-bottom: 28px;
	}

	.quote__ticker {
		font-size: 3.5rem;
		line-height: 1;
		text-shadow: 0 0 24px rgba($sonar, 0.35);
	}

	.quote__name {
		font-size: 1.5rem;
		font-weight: 500;
		margin: 8px 0 10px;
	}

	.quote__facts {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.8125rem;

		li {
			border: 1px solid $grid;
			padding: 2px 8px;
		}
	}

	.profile {
		display: grid;
		grid-template-columns: 140px 1fr;
		gap: 10px 16px;
		margin: 0 0 20px;

		dt {
			color: $fog;
		}

		dd {
			margin: 0;
		}
	}

	.external {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		text-decoration: none;
		font-family: $font-display;
		font-weight: 600;
	}
</style>
