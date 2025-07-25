<template>
	<Stock :cik="cik"/>
</template>

<script lang="ts" setup>
	import { useRoute } from "vue-router";
	import Stock from "@/components/stock/Stock.vue";

	const route = useRoute();

	const cik = route.params.cik;
</script>
