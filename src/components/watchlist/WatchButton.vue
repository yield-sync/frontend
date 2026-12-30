<template>
	<div v-if="app.loggedIn" class="watch">
		<VMenu :close-on-content-click="false" @update:model-value="onToggle">
			<template #activator="{ props: activator }">
				<VBtn v-bind="activator" variant="outlined" color="primary" size="small" prepend-icon="mdi-star-outline">
					Watch
				</VBtn>
			</template>

			<div class="hud-panel watch__menu">
				<button v-for="w in watchlists" :key="w.id" type="button" class="watch__row" @click="add(w)">
					{{ w.name }}
				</button>

				<VForm class="watch__create" @submit.prevent="createAndAdd">
					<VTextField v-model="newName" label="New list name" density="compact" hide-details maxlength="255"/>
					<VBtn type="submit" icon="mdi-plus" size="small" variant="flat" color="primary" aria-label="Create list"/>
				</VForm>

				<p v-if="requestError" class="hud-alert mt-2" role="alert">{{ requestError }}</p>
				<p v-if="successMessage" class="hud-alert hud-alert--ok mt-2" role="status">{{ successMessage }}</p>
			</div>
		</VMenu>
	</div>
</template>

<script setup>
	import { ref } from "vue";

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
	const newName = ref("");
	const requestError = ref("");
	const successMessage = ref("");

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

		&:hover,
		&:focus-visible {
			background: rgba($lavender, 0.12);
		}
	}

	.watch__create {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
	}
</style>
