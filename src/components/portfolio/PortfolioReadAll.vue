<template>
	<section v-if="app.loggedIn">
		<header class="list-head">
			<h1 class="list-head__title">Portfolios</h1>
			<span v-if="app.portfolios.length" class="hud-muted hud-num">
				{{ app.portfolios.length }} of 5
			</span>
		</header>

		<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

		<nav v-if="app.portfolios.length > 0" class="hud-panel hud-panel--flat list" aria-label="Your portfolios">
			<RouterLink
				v-for="p in app.portfolios"
				:key="p.id"
				:to="`/portfolio/${p.id}`"
				class="list__row"
			>
				<span class="list__name">{{ p.name }}</span>
				<span class="list__date hud-muted">Created {{ formatDate(p.created) }}</span>
				<VIcon icon="mdi-chevron-right" class="list__chevron"/>
			</RouterLink>
		</nav>

		<div v-else-if="!requestError" class="hud-panel empty">
			<h2 class="hud-section-title">No portfolios yet</h2>
			<p class="hud-muted mb-0">Create one, then add holdings and set a target for each sector.</p>
		</div>

		<PortfolioCreate class="mt-6"/>
	</section>
</template>

<script setup>
	import { ref, onMounted } from "vue";

	import { errorMessage } from "@/api";
	import useAppStore from "@/stores/App";
	import PortfolioCreate from "./PortfolioCreate.vue";


	const app = useAppStore();

	const requestError = ref("");

	const formatDate = (iso) =>
	{
		return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
	};

	onMounted(async () =>
	{
		if (!app.loggedIn) return;

		try
		{
			await app.getPortfolios();
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	});
</script>

<style scoped lang="scss">
	.list-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: 16px;
	}

	.list-head__title {
		font-size: 1.75rem;
		font-weight: 600;
	}

	.list__row {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: center;
		gap: 16px;
		padding: 18px 20px;
		text-decoration: none;
		color: $foam;
		border-left: 2px solid transparent;
		transition: background-color 0.15s, border-color 0.15s;

		& + & {
			border-top: 1px solid $grid;
		}

		&:hover,
		&:focus-visible {
			background: rgba($lavender, 0.08);
			border-left-color: $lavender;
		}
	}

	.list__name {
		font-family: $font-display;
		font-weight: 600;
		font-size: 1.125rem;
	}

	.list__date {
		font-size: 0.875rem;
	}

	.list__chevron {
		color: $fog;
	}

	@media (max-width: 560px) {
		.list__date {
			display: none;
		}
	}
</style>
