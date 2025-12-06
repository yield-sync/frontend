<template>
	<VContainer class="py-4">
		<VRow align="center" justify="space-between" no-gutters>
			<!-- Logo -->
			<VCol cols="12" md="3" class="d-flex align-center">
				<RouterLink to="/" class="text-decoration-none d-flex align-center">
					<img src="/favicon.png" style="height: 20px; margin-right: 8px;"/>

					<h2 class="text-primary mb-0">Yield Sync</h2>
				</RouterLink>
			</VCol>

			<!-- Search Bar -->
			<VCol cols="12" md="6" class="d-flex justify-center">
				<div style="width: 100%; max-width: 500px;">
					<SearchBars/>
				</div>
			</VCol>

			<!-- Auth Buttons -->
			<VCol cols="12" md="3" class="d-flex justify-end">
				<RouterLink v-if="!app.loggedIn" to="/login">
					<VBtn color="primary" rounded elevation="0" class="text-none mx-2">
						Log In
					</VBtn>
				</RouterLink>

				<VBtn v-else @click="logOut" color="error" variant="flat"
					rounded class="text-none mx-2" elevation="0">
					Log Out
				</VBtn>
			</VCol>
		</VRow>
	</VContainer>
</template>

<script setup>
	import { useRouter } from "vue-router";

	import useAppStore from "@/stores/App";
	import SearchBars from "./SearchBars.vue";


	const app = useAppStore();

	const router = useRouter();

	const logOut = () =>
	{
		localStorage.removeItem("authToken");

		app.setLoggedIn(false);

		router.push("/login");
	};
</script>
