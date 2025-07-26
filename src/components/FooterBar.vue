<template>
	<VContainer>
		<h6 class="text-light">Mode: {{ appStore.mode }}</h6>
	</VContainer>
</template>

<script setup>
	import useAppStore from "@/stores/App";
	const appStore = useAppStore();
</script>
