<template>
	<footer class="footer">
		<div class="footer__inner">
			<span class="footer__brand">Yield Sync</span>
			<span class="hud-muted">Filings from SEC EDGAR</span>
			<span class="hud-muted">Market data from Massive</span>
			<span class="hud-muted">Crypto from CoinGecko</span>
		</div>
	</footer>
</template>

<style scoped lang="scss">
	.footer {
		border-top: 1px solid $grid;
		margin-top: 64px;
	}

	.footer__inner {
		max-width: $page-width;
		margin: 0 auto;
		padding: 20px 24px 32px;
		display: flex;
		flex-wrap: wrap;
		gap: 8px 24px;
		font-size: 0.8125rem;
	}

	.footer__brand {
		font-family: $font-display;
		font-weight: 600;
		color: $fog;
	}
</style>
