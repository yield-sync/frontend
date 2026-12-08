<template>
	<div class="register">
		<section class="hud-panel hud-panel--accent register__panel">
			<img src="/favicon.png" alt="" class="register__mark"/>

			<template v-if="appStore.loggedIn && !loading">
				<h1 class="register__title">You're already logged in</h1>
				<p class="hud-muted register__sub">Log out first if you want to create another account.</p>

				<VBtn color="primary" variant="flat" block size="large" @click="router.push('/')">Go to portfolios</VBtn>
			</template>

			<template v-else-if="appStore.userCreationEnabled === false">
				<h1 class="register__title">Sign-ups are closed</h1>
				<p class="hud-muted register__sub">New accounts aren't being accepted right now. Check back later.</p>

				<VBtn color="primary" variant="flat" block size="large" @click="router.push('/login')">Go to log in</VBtn>
			</template>

			<template v-else>
				<h1 class="register__title">Create an account</h1>
				<p class="hud-muted register__sub">Set up Yield Sync and start tracking your allocation.</p>

				<form @submit.prevent="handleRegister" novalidate>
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
						autocomplete="new-password"
						:disabled="loading"
						class="mb-2"
						hide-details="auto"
					/>

					<ul class="register__rules">
						<li :class="{ 'register__rule--ok': passwordLongEnough }">More than 8 characters</li>
						<li :class="{ 'register__rule--ok': passwordHasSpecial }">At least one special character</li>
						<li :class="{ 'register__rule--ok': passwordIsAscii }">Plain ASCII only (no emoji or accents)</li>
					</ul>

					<VTextField
						v-model="passwordConfirm"
						type="password"
						label="Confirm password"
						autocomplete="new-password"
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
						Create account
					</VBtn>
				</form>

				<p v-if="registerMessage" class="hud-alert hud-alert--ok mt-4" role="status">{{ registerMessage }}</p>
				<p v-if="registerError" class="hud-alert mt-4" role="alert">{{ registerError }}</p>

				<p class="hud-muted register__switch">
					Already have an account?
					<RouterLink to="/login">Log in</RouterLink>
				</p>
			</template>
		</section>
	</div>
</template>

<script setup>
	import { computed, ref } from "vue";
	import { useRouter } from "vue-router";

	import { errorMessage, login, register, setToken } from "@/api";
	import useAppStore from "@/stores/App";

	/** Same set the server's is_valid_password accepts */
	const SPECIAL_CHARACTERS = "`!@#$%^&*()_-+=[]{};':\"\\|,.<>/?~ ";

	const appStore = useAppStore();
	const router = useRouter();

	const email = ref("");
	const password = ref("");
	const passwordConfirm = ref("");
	const registerMessage = ref("");
	const registerError = ref("");
	const loading = ref(false);

	const passwordLongEnough = computed(() => password.value.length > 8);
	const passwordHasSpecial = computed(() => [...password.value].some((c) => SPECIAL_CHARACTERS.includes(c)));
	const passwordIsAscii = computed(() => password.value.length > 0 && /^[\x00-\x7F]*$/.test(password.value));


	/**
	* Check the form before sending it. The server checks again; this only gives faster feedback.
	*/
	function validate()
	{
		if (!/^[^\s@<>"]+@[^\s@<>"]+\.[A-Za-z]{2,}$/.test(email.value.trim()))
		{
			return "Enter a valid email address.";
		}

		if (!passwordLongEnough.value || !passwordHasSpecial.value || !passwordIsAscii.value)
		{
			return "Password does not meet the requirements.";
		}

		if (password.value !== passwordConfirm.value)
		{
			return "Passwords do not match.";
		}

		return "";
	}


	const handleRegister = async () =>
	{
		if (loading.value) return;

		registerMessage.value = "";
		registerError.value = validate();

		if (registerError.value) return;

		loading.value = true;

		try
		{
			await register(email.value.trim(), password.value);

			registerMessage.value = "Account created. Logging you in…";

			const { token } = await login(email.value.trim(), password.value);

			setToken(token);

			appStore.setLoggedIn(true);

			await new Promise((resolve) =>
			{
				return setTimeout(resolve, 700);
			});

			router.push("/");
		}
		catch (error)
		{
			registerMessage.value = "";
			registerError.value = errorMessage(error, "Could not create the account.");

			// Sign-ups were turned off after the page loaded
			if (error?.response?.status === 503)
			{
				appStore.userCreationEnabled = false;
			}
		}
		finally
		{
			loading.value = false;
		}
	};
</script>

<style scoped lang="scss">
	.register {
		min-height: calc(100vh - 220px);
		display: grid;
		place-items: center;
		padding: 48px 16px;
	}

	.register__panel {
		width: 100%;
		max-width: 400px;
		padding: 36px 32px 32px;
	}

	.register__mark {
		height: 36px;
		margin-bottom: 20px;
	}

	.register__title {
		font-size: 1.5rem;
		font-weight: 600;
		margin-bottom: 6px;
	}

	.register__sub {
		font-size: 0.9375rem;
		margin-bottom: 28px;
	}

	.register__rules {
		list-style: none;
		padding: 0;
		margin: 0 0 16px;
		font-size: 0.8125rem;

		li {
			opacity: 0.6;
		}

		li::before {
			content: "○ ";
		}
	}

	.register__rules .register__rule--ok {
		opacity: 1;
		color: rgb(var(--v-theme-success));

		&::before {
			content: "● " !important;
		}
	}

	.register__switch {
		margin-top: 24px;
		font-size: 0.875rem;
		text-align: center;
	}
</style>
