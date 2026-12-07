<template>
	<div class="chart">
		<div class="chart__controls">
			<div class="hud-seg" role="group" aria-label="Candle interval">
				<button
					v-for="cI in [
						'1m', '3m', '5m', '15m', '1h', '1d',
					]"
					:key="cI"
					type="button"
					:aria-pressed="selectedCandleInterval == cI"
					@click="changeCandleInterval(cI)"
				>
					{{ cI }}
				</button>
			</div>

			<div class="hud-seg" role="group" aria-label="Chart type">
				<button type="button" :aria-pressed="chartType === 'line'" @click="chartType = 'line'">Line</button>
				<button type="button" :aria-pressed="chartType === 'candle'" @click="chartType = 'candle'">Candle</button>
			</div>
		</div>

		<div class="chart__canvas">
			<div v-if="loading" class="chart__state hud-muted">Loading chart…</div>
			<div v-else-if="requestError" class="chart__state hud-muted">{{ requestError }}</div>
			<div v-else-if="candles.length === 0" class="chart__state">
				<span>No {{ selectedCandleInterval }} candles yet for this stock.</span>
				<span class="hud-muted">They appear once the candle generator has recorded this interval.</span>
			</div>
			<template v-else>
				<StockChartCandle v-if="chartType === 'candle'" :candles/>
				<StockChartLine v-if="chartType === 'line'" :candles :selectedCandleInterval/>
			</template>
		</div>
	</div>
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

<style scoped lang="scss">
	.chart__controls {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		margin-bottom: 12px;
	}

	.chart__canvas {
		position: relative;
		height: 440px;
		padding: 16px 8px 8px 16px;
		border: 1px solid $grid;
		background: rgba($abyss, 0.55);
	}

	.chart__state {
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		text-align: center;
	}
</style>
