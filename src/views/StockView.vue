<template>
	<Stock :isin="isin"/>
</template>

<script lang="ts" setup>
	import { useRoute } from "vue-router";
	import Stock from "@/components/stock/Stock.vue";

	const route = useRoute();

	const isin = route.params.isin;
</script>
