<template>
	<VContainer>
		<h6 class="text-light">URL: {{ appStore.baseAPIURL }}</h6>

		<h6 class="text-light">Mode: {{ appStore.mode }}</h6>
	</VContainer>
</template>

<script setup>
	import useAppStore from "@/stores/App";
	const appStore = useAppStore();
</script>
