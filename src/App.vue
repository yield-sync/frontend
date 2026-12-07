<template>
	<VApp>
		<NavigationBar/>

		<VMain>
			<RouterView/>
		</VMain>

		<FooterBar/>
	</VApp>
</template>

<script setup>
	import { RouterView } from "vue-router";

	import NavigationBar from "@/components/NavigationBar.vue";
	import FooterBar from "@/components/FooterBar.vue";
	import useAppStore from "@/stores/App";


	const appStore = useAppStore();

	appStore.init();
</script>

<style lang="scss">
	@import "@/styles/hud.scss";
</style>
