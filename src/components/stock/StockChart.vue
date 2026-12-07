<template>

	<VRow>
		<VCol cols="12" md="8">
			<VBtn
				v-for="cI in [
					'1m', '3m', '5m', '15m', '1h', '1d',
				]"
				@click="changeCandleInterval(cI)"
				:key="cI"
				color="primary"
				density="compact"
				class="mr-1 mb-2 px-0 py-0"
				rounded="lg"
				:variant="selectedCandleInterval == cI ? 'flat' : ''"
			>
				{{ cI }}
			</VBtn>
		</VCol>

		<VCol cols="12" md="4">
			<VTabs fixed-tabs v-model="chartType" background-color="transparent" class="mt-0">
				<VTab value="line" text="Line"/>

				<VTab value="candle" text="Candle"/>
			</VTabs>
		</VCol>
	</VRow>

	<div class="px-4 py-4 border border-primary rounded-lg" style="height: 500px;">
		<div v-if="loading" class="text-center">Loading Chart..</div>
		<div v-else-if="candles.length === 0" class="text-center text-light">
			No {{ selectedCandleInterval }} candles yet for this stock.
		</div>
		<div v-else style="height: 100%;">
			<StockChartCandle v-if="chartType === 'candle'" :candles/>
			<StockChartLine v-if="chartType === 'line'" :candles :selectedCandleInterval/>
		</div>
	</div>

	<h3 v-if="requestError" class="text-danger">{{ requestError }}</h3>
</template>

<script setup>
	import "chartjs-adapter-date-fns";
	import { onMounted, ref } from "vue";

	import { errorMessage, getCandles } from "@/api";
	import StockChartLine from "./StockChartLine.vue";
	import StockChartCandle from "./StockChartCandle.vue";
	import useStockStore from "../../stores/Stock";
	import useStockCandleStore from "../../stores/StockCandle";


	const emit = defineEmits([
		"update:interval",
	]);

	const stockStore = useStockStore();
	const stockCandleStore = useStockCandleStore();

	const loading = ref(true);
	const chartType = ref("line");
	const selectedCandleInterval = ref("1m");
	const candles = ref([
	]);
	const requestError = ref("");

	const props = defineProps({
		cik: [
			String,
		]
	});

	/**
	* Button label -> server timeframe (minutes) and how many candles to show
	*/
	const INTERVALS = {
		"1m": { timeframe: 1, count: 360 },
		"3m": { timeframe: 3, count: 120 },
		"5m": { timeframe: 5, count: 160 },
		"15m": { timeframe: 15, count: 160 },
		"1h": { timeframe: 60, count: 300 },
		"1d": { timeframe: 1440, count: 365 },
	};


	/**
	* Server candles (oldest first) -> chart candles, newest first. The line chart, price and % change read index 0 as
	* the latest candle.
	*/
	const convertCandles = (data) =>
	{
		return data.map(
			({ open, close, high, low, end }) =>
			{
				if (open == null || close == null || high == null || low == null)
				{
					return null;
				}

				return {
					x: new Date(end),
					c: Number(close),
					h: Number(high),
					l: Number(low),
					o: Number(open),
				};
			}
		).filter(
			(candle) =>
			{
				return candle !== null;
			}
		).reverse();
	};

	const changeCandleInterval = async (interval) =>
	{
		const { timeframe, count } = INTERVALS[interval];

		loading.value = true;
		requestError.value = "";
		selectedCandleInterval.value = interval;

		emit("update:interval", interval);

		try
		{
			candles.value = convertCandles(await getCandles(props.cik, timeframe, count));

			stockCandleStore.addStockCandle(interval, props.cik, candles.value);
		}
		catch (error)
		{
			candles.value = [
			];

			requestError.value = errorMessage(error, "Failed to load candles.");
		}

		loading.value = false;
	};

	onMounted(async () =>
	{
		if (!stockStore.stock[props.cik])
		{
			requestError.value = `Stock not found with cik "${props.cik}".`;
			loading.value = false;

			return;
		}

		await changeCandleInterval(selectedCandleInterval.value);
	});
</script>
