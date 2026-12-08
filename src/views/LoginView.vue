<template>
	<div class="login">
		<section class="hud-panel hud-panel--accent login__panel">
			<img src="/favicon.png" alt="" class="login__mark"/>

			<template v-if="appStore.loggedIn && !loading">
				<h1 class="login__title">You're already logged in</h1>
				<p class="hud-muted login__sub">Pick up where you left off.</p>

				<VBtn color="primary" variant="flat" block size="large" @click="router.push('/')">Go to portfolios</VBtn>
			</template>

			<template v-else>
				<h1 class="login__title">Log in to Yield Sync</h1>
				<p class="hud-muted login__sub">Track your portfolio against the allocation you planned.</p>

				<form @submit.prevent="handleLogin" novalidate>
					<VTextField
						v-model="email"
						type="email"
						label="Email"
						autocomplete="email"
						:disabled="loading"
						class="mb-3"
						hide-details="auto"
					/>

					<VTextField
						v-model="password"
						type="password"
						label="Password"
						autocomplete="current-password"
						:disabled="loading"
						class="mb-5"
						hide-details="auto"
					/>

					<VBtn
						type="submit"
						color="primary"
						variant="flat"
						block
						size="large"
						:loading="loading"
					>
						Log in
					</VBtn>
				</form>

				<p v-if="loginMessage" class="hud-alert hud-alert--ok mt-4" role="status">{{ loginMessage }}</p>
				<p v-if="loginError" class="hud-alert mt-4" role="alert">{{ loginError }}</p>

				<p v-if="appStore.userCreationEnabled !== false" class="hud-muted login__switch">
					New here?
					<RouterLink to="/register">Create an account</RouterLink>
				</p>
			</template>
		</section>
	</div>
</template>

<script setup>
	import { ref } from "vue";
	import { useRouter } from "vue-router";

	import { errorMessage, login, setToken } from "@/api";
	import useAppStore from "@/stores/App";

	const appStore = useAppStore();
	const router = useRouter();

	const email = ref("");
	const password = ref("");
	const loginMessage = ref("");
	const loginError = ref("");
	const loading = ref(false);


	const handleLogin = async () =>
	{
		if (loading.value) return;

		loading.value = true;

		try
		{
			const { token } = await login(email.value, password.value);

			loginError.value = "";

			loginMessage.value = "Logged in.";

			setToken(token);

			appStore.setLoggedIn(true);

			await new Promise((resolve) =>
			{
				return setTimeout(resolve, 500);
			});

			router.push("/");
		}
		catch (error)
		{
			loginError.value = errorMessage(error, "Login failed.");
		}
		finally
		{
			loading.value = false;
		}
	};
</script>

<style scoped lang="scss">
	.login {
		min-height: calc(100vh - 220px);
		display: grid;
		place-items: center;
		padding: 48px 16px;
	}

	.login__panel {
		width: 100%;
		max-width: 400px;
		padding: 36px 32px 32px;
	}

	.login__mark {
		height: 36px;
		margin-bottom: 20px;
	}

	.login__title {
		font-size: 1.5rem;
		font-weight: 600;
		margin-bottom: 6px;
	}

	.login__switch {
		margin-top: 24px;
		font-size: 0.875rem;
		text-align: center;
	}

	.login__sub {
		font-size: 0.9375rem;
		margin-bottom: 28px;
	}
</style>
