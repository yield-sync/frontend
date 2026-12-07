<template>
	<header class="head">
		<template v-if="!updatePortfolioToggle">
			<h1 class="head__name">{{ portfolio.name }}</h1>

			<VMenu location="bottom end">
				<template #activator="{ props }">
					<VBtn
						icon="mdi-dots-horizontal"
						v-bind="props"
						variant="text"
						size="small"
						aria-label="Portfolio options"
					/>
				</template>

				<VList density="compact" min-width="180">
					<VListItem prepend-icon="mdi-pencil-outline" @click="updatePortfolioToggle = true">
						<VListItemTitle>Rename</VListItemTitle>
					</VListItem>
					<VListItem prepend-icon="mdi-trash-can-outline" base-color="error" @click="$emit('confirm-delete')">
						<VListItemTitle>Delete portfolio</VListItemTitle>
					</VListItem>
				</VList>
			</VMenu>
		</template>

		<PortfolioUpdateName
			v-else
			:id="String(id)"
			:name="portfolio.name"
			:rules="[]"
			:loading="loading"
			class="head__rename"
			@submit="onSubmit"
			@cancel="updatePortfolioToggle = false"
		/>
	</header>
</template>

<script setup lang="ts">
	import { ref } from "vue";

	import PortfolioUpdateName from "./PortfolioUpdateName.vue";


	defineProps<{
		id: string | number;
		portfolio: { name: string };
		loading: boolean;
	}>();

	const emit = defineEmits([
		"confirm-delete",
		"update-name",
	]);

	const updatePortfolioToggle = ref(false);

	const onSubmit = (name: string) =>
	{
		emit("update-name", name);

		updatePortfolioToggle.value = false;
	};
</script>

<style scoped lang="scss">
	.head {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 56px;
	}

	.head__name {
		font-size: 2.25rem;
		font-weight: 600;
		margin: 0;
	}

	.head__rename {
		flex: 1;
		max-width: 560px;
	}
</style>
