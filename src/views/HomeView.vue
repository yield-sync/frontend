<template>
	<LandingHero v-if="!app.loggedIn"/>

	<div v-else class="page">
		<PortfolioReadAll/>
	</div>
</template>

<script setup>
	import LandingHero from "@/components/LandingHero.vue";
	import PortfolioReadAll from "@/components/portfolio/PortfolioReadAll.vue";
	import useAppStore from "@/stores/App";


	const app = useAppStore();
</script>

<style scoped lang="scss">
	.page {
		max-width: $page-width;
		margin: 0 auto;
		padding: 40px 24px 0;
	}
</style>
