<template>
	<div class="search">
		<div class="hud-seg search__mode" role="group" aria-label="Search for">
			<button type="button" :aria-pressed="searchAssetType === 0" @click="searchAssetType = 0">Stock</button>
			<button type="button" :aria-pressed="searchAssetType === 1" @click="searchAssetType = 1">Crypto</button>
		</div>

		<div class="search__field">
			<StockSearchBar v-if="searchAssetType === 0"/>
			<CryptoSearchBar v-else/>
		</div>
	</div>
</template>

<script setup>
	import { ref } from "vue";

	import CryptoSearchBar from "@/components/cryptocurrency/CryptocurrencySearchBar.vue";
	import StockSearchBar from "@/components/stock/StockSearchBar.vue";


	const searchAssetType = ref(0);
</script>

<style scoped lang="scss">
	.search {
		display: flex;
		align-items: stretch;
	}

	.search__mode {
		flex: none;
		border-right: 0;

		button {
			padding: 0 12px;
		}
	}

	.search__field {
		flex: 1;
		min-width: 0;
	}
</style>
