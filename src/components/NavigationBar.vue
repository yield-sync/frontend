<template>
	<header class="topbar">
		<div class="topbar__inner">
			<RouterLink to="/" class="brand" aria-label="Yield Sync home">
				<img src="/favicon.png" alt="" class="brand__mark"/>
				<span class="brand__name">Yield Sync</span>
			</RouterLink>

			<div class="topbar__search">
				<SearchBars/>
			</div>

			<div class="topbar__auth">
				<template v-if="!app.loggedIn">
					<RouterLink v-if="app.userCreationEnabled !== false" to="/register" class="text-decoration-none">
						<VBtn variant="text" size="small" class="text-medium-emphasis">Sign up</VBtn>
					</RouterLink>

					<RouterLink to="/login" class="text-decoration-none">
						<VBtn color="primary" variant="flat" size="small">Log in</VBtn>
					</RouterLink>
				</template>

				<template v-else>
					<VBtn to="/watchlist" variant="text" size="small" class="text-medium-emphasis">
						Watchlists
					</VBtn>

					<VBtn @click="logOut" variant="text" size="small" class="text-medium-emphasis">
						Log out
					</VBtn>
				</template>
			</div>
		</div>
	</header>
</template>

<script setup>
	import { useRouter } from "vue-router";

	import useAppStore from "@/stores/App";
	import SearchBars from "./SearchBars.vue";


	const app = useAppStore();
	const router = useRouter();

	const logOut = () =>
	{
		app.logout();

		router.push("/login");
	};
</script>

<style scoped lang="scss">
	.topbar {
		position: sticky;
		top: 0;
		z-index: 20;
		background: rgba($abyss, 0.88);
		backdrop-filter: blur(8px);
		border-bottom: 1px solid $grid;
	}

	.topbar__inner {
		max-width: $page-width;
		margin: 0 auto;
		padding: 12px 24px;
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 24px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
	}

	.brand__mark {
		height: 24px;
		width: auto;
	}

	.brand__name {
		font-family: $font-display;
		font-weight: 600;
		font-size: 1.125rem;
		color: $foam;
		letter-spacing: 0.02em;
	}

	.topbar__search {
		justify-self: center;
		width: 100%;
		max-width: 560px;
	}

	@media (max-width: 760px) {
		.topbar__inner {
			grid-template-columns: 1fr auto;
			gap: 12px;
			padding: 10px 16px;
		}

		.topbar__search {
			grid-column: 1 / -1;
			grid-row: 2;
			max-width: none;
		}
	}
</style>
