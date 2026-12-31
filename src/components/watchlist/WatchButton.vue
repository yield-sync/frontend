<template>
	<div v-if="app.loggedIn" class="watch">
		<VMenu :close-on-content-click="false" @update:model-value="onToggle">
			<template #activator="{ props: activator }">
				<VBtn v-bind="activator" variant="outlined" color="primary" size="small" prepend-icon="mdi-star-outline">
					Watch
				</VBtn>
			</template>

			<div class="hud-panel watch__menu">
				<button
					v-for="w in watchlists"
					:key="w.id"
					type="button"
					class="watch__row"
					:disabled="isHeld(w)"
					@click="add(w)"
				>
					{{ w.name }}
					<VIcon v-if="isHeld(w)" icon="mdi-check" size="small" aria-label="Already on this list"/>
				</button>

				<VForm class="watch__create" @submit.prevent="createAndAdd">
					<VTextField v-model="newName" label="New list name" density="compact" hide-details maxlength="255"/>
					<VBtn type="submit" icon="mdi-plus" size="small" variant="flat" color="primary" aria-label="Create list"/>
				</VForm>

				<p v-if="requestError" class="hud-alert mt-2" role="alert">{{ requestError }}</p>
				<p v-if="successMessage" class="hud-alert hud-alert--ok mt-2" role="status">{{ successMessage }}</p>
			</div>
		</VMenu>

		<p v-if="holding.length" class="watch__holding">
			On your lists:
			<RouterLink v-for="w in holding" :key="w.id" :to="`/watchlist/${w.id}`" class="watch__list">
				{{ w.name }}
			</RouterLink>
		</p>
	</div>
</template>

<script setup>
	import { ref, watch } from "vue";

	import { addToWatchlist, createWatchlist, errorMessage, listWatchlists } from "@/api";
	import useAppStore from "@/stores/App";


	const props = defineProps({
		asset: {
			type: Object,
			required: true,
		},
	});

	const app = useAppStore();

	const watchlists = ref([
	]);
	const holding = ref([
	]);
	const newName = ref("");
	const requestError = ref("");
	const successMessage = ref("");

	const assetKey = () => props.asset.cik ?? props.asset.coingecko_id;

	const isHeld = (watchlist) => holding.value.some((held) => held.id === watchlist.id);

	const loadHolding = async () =>
	{
		holding.value = [
		];

		const key = assetKey();

		if (!app.loggedIn || !key) return;

		try
		{
			const lists = await listWatchlists(props.asset);

			// The page may have moved to another asset while this was loading
			if (key === assetKey()) holding.value = lists;
		}
		catch
		{
			// The line is extra information, so the page stays usable without it
		}
	};

	watch([assetKey, () => app.loggedIn], loadHolding, { immediate: true });

	const onToggle = async (open) =>
	{
		if (!open) return;

		requestError.value = "";
		successMessage.value = "";

		try
		{
			watchlists.value = await listWatchlists();
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	const add = async (watchlist) =>
	{
		requestError.value = "";
		successMessage.value = "";

		try
		{
			await addToWatchlist(watchlist.id, props.asset);

			successMessage.value = `Added to ${watchlist.name}.`;

			if (!isHeld(watchlist)) holding.value.push(watchlist);
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	const createAndAdd = async () =>
	{
		if (!newName.value.trim()) return;

		requestError.value = "";

		try
		{
			const watchlist = await createWatchlist(newName.value);

			watchlists.value.push(watchlist);
			newName.value = "";

			await add(watchlist);
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};
</script>

<style scoped lang="scss">
	.watch {
		margin-top: 12px;
	}

	.watch__menu {
		width: 280px;
		padding: 12px;
		background: $hull-raised;
	}

	.watch__row {
		display: block;
		width: 100%;
		text-align: left;
		background: transparent;
		border: 0;
		color: $foam;
		padding: 8px;
		cursor: pointer;

		&:hover:enabled,
		&:focus-visible {
			background: rgba($lavender, 0.12);
		}

		&:disabled {
			cursor: default;
			opacity: 0.7;
		}
	}

	.watch__holding {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 10px;
		margin-top: 8px;
		font-size: 0.85rem;
	}

	.watch__list {
		color: $lavender;
	}

	.watch__create {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}
</style>
