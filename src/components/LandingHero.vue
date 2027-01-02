<template>
	<div class="landing">
		<section class="hero">
			<div class="hero__copy">
				<h1 class="hero__title">See where your portfolio has drifted.</h1>
				<p class="hero__lede">
					Set a target for every sector. Yield Sync lines your holdings up against it, using company filings
					from the SEC and minute-by-minute market data.
				</p>

				<div class="hero__actions">
					<RouterLink to="/login" class="text-decoration-none">
						<VBtn color="primary" variant="flat" size="x-large">Log in</VBtn>
					</RouterLink>
				</div>
			</div>

			<figure class="hud-panel hud-panel--accent demo" aria-label="Example portfolio">
				<header class="demo__head">
					<div>
						<figcaption class="demo__title">Example portfolio</figcaption>
						<p class="demo__count hud-num" aria-live="polite">
							{{ onTarget }} of {{ sectors.length }} sectors on target
						</p>
					</div>

					<VBtn
						:color="balanced ? undefined : 'primary'"
						:variant="balanced ? 'outlined' : 'flat'"
						size="small"
						@click="balanced = !balanced"
					>
						{{ balanced ? "Reset" : "Rebalance" }}
					</VBtn>
				</header>

				<ul class="demo__rows">
					<li v-for="s in rows" :key="s.sector" class="demo__row">
						<div class="demo__row-head">
							<span class="demo__sector">{{ s.sector }}</span>
							<span class="demo__status hud-num" :class="`is-${s.status}`">{{ s.statusText }}</span>
						</div>

						<DriftGauge
							:allocated="s.shown"
							:target="s.target"
							:label="`${s.sector}: ${s.shown}% allocated, target ${s.target}%`"
						/>
					</li>
				</ul>

				<p class="demo__legend hud-muted">
					<span><i class="swatch swatch--fill"></i>Allocated</span>
					<span><i class="swatch swatch--target"></i>Target</span>
					<span><i class="swatch swatch--over"></i>Over</span>
					<span><i class="swatch swatch--under"></i>Under</span>
				</p>
			</figure>
		</section>

		<section class="sources" aria-label="Where the data comes from">
			<div class="sources__item">
				<h2 class="sources__title">Company filings</h2>
				<p class="hud-muted">
					Earnings per share, revenue and shares outstanding come straight from SEC EDGAR, the same filings
					companies submit to regulators.
				</p>
			</div>

			<div class="sources__item">
				<h2 class="sources__title">Minute candles</h2>
				<p class="hud-muted">
					Price history from one-minute bars up to daily candles, recorded for every stock Yield Sync tracks.
				</p>
			</div>

			<div class="sources__item">
				<h2 class="sources__title">Stocks and crypto together</h2>
				<p class="hud-muted">
					Hold both in one portfolio. Crypto gets sectors of its own, and industries like DeFi - Layer 1 or DeFi - Lending.
				</p>
			</div>
		</section>
	</div>
</template>

<script setup lang="ts">
	import { computed, onMounted, ref } from "vue";

	import DriftGauge from "@/components/DriftGauge.vue";


	/** Drift within this many points counts as on target (same as the portfolio page) */
	const ON_TARGET_TOLERANCE = 1;

	const sectors = [
		{ sector: "Technology", allocated: 42, target: 35 },
		{ sector: "Financial Services", allocated: 20.4, target: 20 },
		{ sector: "Healthcare", allocated: 11, target: 15 },
		{ sector: "Consumer Defensive", allocated: 20.6, target: 20 },
		{ sector: "Energy", allocated: 6, target: 10 },
	];

	// Gauges start empty and fill once on load; Rebalance slides every sector to its target
	const loaded = ref(false);
	const balanced = ref(false);

	const rows = computed(() =>
	{
		return sectors.map((s) =>
		{
			const shown = !loaded.value ? 0 : balanced.value ? s.target : s.allocated;
			const drift = Math.round((shown - s.target) * 100) / 100;

			let status = "ok";
			let statusText = "On target";

			if (drift > ON_TARGET_TOLERANCE)
			{
				status = "over";
				statusText = `${drift.toFixed(1)} over`;
			}
			else if (drift < -ON_TARGET_TOLERANCE)
			{
				status = "under";
				statusText = `${Math.abs(drift).toFixed(1)} under`;
			}

			return { ...s, shown, status, statusText };
		});
	});

	const onTarget = computed(() =>
	{
		if (!loaded.value) return 0;

		return rows.value.filter((r) =>
		{
			return r.status === "ok";
		}).length;
	});

	onMounted(() =>
	{
		// Next frame so the width transition runs from 0
		requestAnimationFrame(() =>
		{
			requestAnimationFrame(() =>
			{
				loaded.value = true;
			});
		});
	});
</script>

<style scoped lang="scss">
	.landing {
		max-width: $page-width;
		margin: 0 auto;
		padding: 72px 24px 0;
	}

	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
		gap: 64px;
		align-items: center;
	}

	.hero__title {
		font-size: clamp(2.5rem, 5vw, 3.75rem);
		font-weight: 600;
		line-height: 1.04;
		letter-spacing: -0.01em;
		max-width: 12ch;
		margin: 0 0 24px;
	}

	.hero__lede {
		font-size: 1.125rem;
		color: $fog;
		max-width: 46ch;
		margin: 0 0 36px;
	}

	.demo {
		margin: 0;
		padding: 28px;
	}

	.demo__head {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
		margin-bottom: 24px;
	}

	.demo__title {
		font-family: $font-display;
		font-weight: 600;
		font-size: 1.0625rem;
		color: $foam;
	}

	.demo__count {
		color: $fog;
		font-size: 0.875rem;
		margin: 4px 0 0;
	}

	.demo__rows {
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.demo__row + .demo__row {
		margin-top: 22px;
	}

	.demo__row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-bottom: 9px;
		font-size: 0.9375rem;
	}

	.demo__sector {
		color: $foam;
	}

	.demo__status {
		font-family: $font-display;
		font-weight: 600;
		font-size: 0.875rem;
		transition: color 0.4s;

		&.is-ok { color: $mint; }
		&.is-over { color: $flare; }
		&.is-under { color: $amber; }
	}

	.demo__legend {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
		margin: 26px 0 0;
		padding-top: 16px;
		border-top: 1px solid $grid;
		font-size: 0.8125rem;

		span {
			display: inline-flex;
			align-items: center;
			gap: 6px;
		}
	}

	.swatch {
		display: inline-block;
		width: 14px;
		height: 8px;

		&--fill { background: $sonar; }
		&--target { width: 2px; height: 14px; background: $lavender; box-shadow: 0 0 6px $lavender; }
		&--over { background: $flare; }
		&--under { border: 1px dashed $amber; }
	}

	.sources {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin-top: 96px;
		border-top: 1px solid $grid;
	}

	.sources__item {
		padding: 28px 28px 0 0;

		& + & {
			padding-left: 28px;
			border-left: 1px solid $grid;
		}

		p {
			margin: 0;
			max-width: 36ch;
		}
	}

	.sources__title {
		font-size: 1.0625rem;
		font-weight: 600;
		margin: 0 0 10px;
	}

	@media (max-width: 900px) {
		.landing {
			padding-top: 40px;
		}

		.hero {
			grid-template-columns: minmax(0, 1fr);
			gap: 40px;
		}

		.sources {
			grid-template-columns: minmax(0, 1fr);
			margin-top: 56px;
		}

		.sources__item,
		.sources__item + .sources__item {
			padding: 24px 0;
			border-left: 0;
		}

		.sources__item + .sources__item {
			border-top: 1px solid $grid;
		}
	}
</style>
