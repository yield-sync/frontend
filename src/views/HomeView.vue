<template>
	<div class="page">
		<VTabs v-model="tab" class="hud-tabs mb-8" color="primary" density="comfortable">
			<VTab v-if="app.loggedIn" value="portfolios">Portfolios</VTab>
			<VTab value="news">Market news</VTab>
			<VTab value="heatmap">Heatmap</VTab>
		</VTabs>

		<VTabsWindow v-model="tab">
			<VTabsWindowItem v-if="app.loggedIn" value="portfolios">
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
	import { ref } from "vue";

	import PortfolioReadAll from "@/components/portfolio/PortfolioReadAll.vue";
	import TradingViewWidgetHeatMap from "@/components/tradingview-widgets/TradingViewWidgetHeatMap.vue";
	import TradingViewWidgetNews from "@/components/tradingview-widgets/TradingViewWidgetNews.vue";
	import useAppStore from "@/stores/App";


	const app = useAppStore();

	const tab = ref(app.loggedIn ? "portfolios" : "news");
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
