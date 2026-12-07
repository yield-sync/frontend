<template>
	<div v-if="appStore.loggedIn">
		<VForm @submit.prevent="createPortfolio" validate-on="submit lazy" ref="formRef" class="create">
			<VTextField
				v-model="portfolioName"
				:rules="rules"
				label="New portfolio name"
				hide-details="auto"
				class="create__field"
			/>

			<VBtn
				:loading="loading"
				color="primary"
				variant="flat"
				type="submit"
				size="large"
				class="create__btn"
				prepend-icon="mdi-plus"
			>
				Create portfolio
			</VBtn>
		</VForm>

		<p v-if="requestError" class="hud-alert mt-3" role="alert">{{ requestError }}</p>
		<p v-if="successMessage" class="hud-alert hud-alert--ok mt-3" role="status">{{ successMessage }}</p>
	</div>
</template>

<script setup>
	import { ref } from "vue";
	import { createPortfolio as apiCreatePortfolio, errorMessage } from "@/api";
	import useAppStore from "@/stores/App";

	const appStore = useAppStore();

	const portfolioName = ref("");
	const requestError = ref("");
	const successMessage = ref("");
	const loading = ref(false);
	const formRef = ref(null);

	const rules = [
		(value) =>
		{
			return !!value || "Portfolio name is required";
		},
		(value) =>
		{
			return value.trim().length <= 255 || "Name must be 255 characters or fewer";
		},
	];


	const createPortfolio = async () =>
	{
		if (!appStore.loggedIn) return;

		requestError.value = "";
		successMessage.value = "";

		const form = formRef.value;
		const isValid = await form.validate();

		if (!isValid.valid) return;

		loading.value = true;

		try
		{
			await apiCreatePortfolio(portfolioName.value);

			await appStore.getPortfolios();

			successMessage.value = "Portfolio created.";
			portfolioName.value = "";

			// TODO: Force the portfolio list to update in the portfolio "All" component. The data should be centralized
			// in a store.
		}
		catch (error)
		{
			requestError.value = errorMessage(error, "Failed to create portfolio.");
		}
		finally
		{
			loading.value = false;
		}
	};
</script>

<style scoped lang="scss">
	.create {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}

	.create__field {
		flex: 1;
	}

	.create__btn {
		height: 48px !important;
	}

	@media (max-width: 560px) {
		.create {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
