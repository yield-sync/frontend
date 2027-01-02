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
				<span>No {{ selectedCandleInterval }} candles yet for this {{ props.coingeckoId ? "coin" : "stock" }}.</span>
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

	import { errorMessage, getCandles, getCryptocurrencyCandles } from "@/api";
	import StockChartLine from "./StockChartLine.vue";
	import StockChartCandle from "./StockChartCandle.vue";


	/**
	* update:candles fires with { interval, candles } after each load, so the page can show the latest price and the
	* change over the window from the same data the chart draws
	*/
	const emit = defineEmits([
		"update:candles",
	]);

	const loading = ref(true);
	const chartType = ref("line");
	const selectedCandleInterval = ref("1m");
	const candles = ref([
	]);
	const requestError = ref("");

	const props = defineProps({
		/** A stock's CIK, or else a coin's CoinGecko id */
		cik: [
			String,
		],
		coingeckoId: [
			String,
		],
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
	* Server candles (oldest first) -> chart candles, newest first. The line chart and the page read index 0 as the latest
	* candle.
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
					x: new Date(end).getTime(),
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

		try
		{
			const data = props.coingeckoId
				? await getCryptocurrencyCandles(props.coingeckoId, timeframe, count)
				: await getCandles(props.cik, timeframe, count);

			candles.value = convertCandles(data);
		}
		catch (error)
		{
			candles.value = [
			];

			requestError.value = errorMessage(error, "Failed to load candles.");
		}

		loading.value = false;

		emit("update:candles", { interval, candles: candles.value });
	};

	onMounted(async () =>
	{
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
