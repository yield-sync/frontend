<template>
	<LandingHero v-if="!app.loggedIn"/>

	<div v-else class="page">
		<VTabs v-model="tab" class="hud-tabs mb-8" color="primary" density="comfortable">
			<VTab value="portfolios">Portfolios</VTab>
			<VTab value="news">Market news</VTab>
			<VTab value="heatmap">Heatmap</VTab>
		</VTabs>

		<VTabsWindow v-model="tab">
			<VTabsWindowItem value="portfolios">
				<PortfolioReadAll/>
			</VTabsWindowItem>

			<VTabsWindowItem value="news">
				<div class="hud-panel hud-panel--flat widget">
					<TradingViewWidgetNews/>
				</div>
			</VTabsWindowItem>

			<VTabsWindowItem value="heatmap">
				<div class="hud-panel hud-panel--flat widget">
					<TradingViewWidgetHeatMap/>
				</div>
			</VTabsWindowItem>
		</VTabsWindow>
	</div>
</template>

<script setup>
	import { defineAsyncComponent, ref } from "vue";

	import LandingHero from "@/components/LandingHero.vue";
	import PortfolioReadAll from "@/components/portfolio/PortfolioReadAll.vue";
	// Only logged-in users see the market widgets, so load them on demand
	const TradingViewWidgetHeatMap = defineAsyncComponent(() =>
	{
		return import("@/components/tradingview-widgets/TradingViewWidgetHeatMap.vue");
	});
	const TradingViewWidgetNews = defineAsyncComponent(() =>
	{
		return import("@/components/tradingview-widgets/TradingViewWidgetNews.vue");
	});
	import useAppStore from "@/stores/App";


	const app = useAppStore();

	const tab = ref("portfolios");
</script>

<style scoped lang="scss">
	.page {
		max-width: 880px;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.widget {
		overflow: hidden;
	}
</style>
