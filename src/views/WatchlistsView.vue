<template>
	<div class="page">
		<h1 class="title">Watchlists</h1>

		<p v-if="!app.loggedIn" class="hud-muted">Log in to see your watchlists.</p>

		<template v-else>
			<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

			<nav v-if="watchlists.length > 0" class="hud-panel hud-panel--flat" aria-label="Your watchlists">
				<RouterLink v-for="w in watchlists" :key="w.id" :to="`/watchlist/${w.id}`" class="row">
					<span>{{ w.name }}</span>
					<VIcon icon="mdi-chevron-right"/>
				</RouterLink>
			</nav>

			<p v-else-if="!requestError" class="hud-muted">No watchlists yet.</p>

			<VForm class="create" @submit.prevent="create">
				<VTextField v-model="newName" label="New watchlist name" hide-details maxlength="255"/>
				<VBtn type="submit" color="primary" variant="flat" size="large" prepend-icon="mdi-plus">Create list</VBtn>
			</VForm>
		</template>
	</div>
</template>

<script setup>
	import { onMounted, ref } from "vue";

	import { createWatchlist, errorMessage, listWatchlists } from "@/api";
	import useAppStore from "@/stores/App";


	const app = useAppStore();

	const watchlists = ref([
	]);
	const newName = ref("");
	const requestError = ref("");

	const load = async () =>
	{
		try
		{
			watchlists.value = await listWatchlists();
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	const create = async () =>
	{
		if (!newName.value.trim()) return;

		requestError.value = "";

		try
		{
			await createWatchlist(newName.value);

			newName.value = "";

			await load();
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	onMounted(async () =>
	{
		if (app.loggedIn) await load();
	});
</script>

<style scoped lang="scss">
	.page {
		max-width: $page-width;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.title {
		font-size: 1.75rem;
		font-weight: 600;
		margin-bottom: 16px;
	}

	.row {
		display: flex;
		justify-content: space-between;
		padding: 18px 20px;
		color: $foam;
		text-decoration: none;

		& + & {
			border-top: 1px solid $grid;
		}

		&:hover,
		&:focus-visible {
			background: rgba($lavender, 0.08);
		}
	}

	.create {
		display: flex;
		gap: 12px;
		align-items: center;
		margin-top: 24px;
	}
</style>
