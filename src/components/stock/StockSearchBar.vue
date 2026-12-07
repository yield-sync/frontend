<template>
	<div class="position-relative" ref="wrapperRef">
		<!-- Input field -->
		<VTextField
			v-model="query"
			@keydown.esc.prevent="hideSuggestions"
			@keydown.down.prevent="moveSelection(1)"
			@keydown.up.prevent="moveSelection(-1)"
			@keydown.enter.prevent="handleEnter"
			@update:modelValue="fetchSuggestions"
			variant="outlined"
			rounded="xl"
			label="Stock Symbol"
			append-inner-icon="mdi-magnify"
			ref="inputRef"
			hide-details
			density="compact"
			class="text-light"
		/>

		<h6 v-if="searchError" class="mt-5 text-center text-danger">{{ searchError }}</h6>

		<!-- Suggestions -->
		<div
			v-if="suggestions.length && isListVisible"
			class="position-absolute w-100 mt-3 bg-dark-light rounded text-light elevation-5"
			:style="{
				zIndex: 1000000,
				maxHeight: '200px',
				minHeight: '44px',
				overflowY: 'auto',
				top: `${inputHeight}px`
			}"
		>
			<VRow
				v-for="(a, i) in suggestions"
				:key="`${a.cik}-${a.symbol}`"
				class="w-100 m-0 px-2 py-2"
				no-gutters
				:class="{
					'bg-secondary text-light': i === selectedIndex || i === hoveredIndex
				}"
				@mouseenter="hoveredIndex = i"
				@mouseleave="hoveredIndex = null"
				@mousedown.prevent="navigateToStock(a.cik)"
			>
				<VCol cols="2" sm="2" md="3">
					<span class="text-primary">{{ a.symbol }}</span>
				</VCol>

				<VCol cols="10" sm="10" md="9">
					{{ a.name }}
				</VCol>
			</VRow>
		</div>
	</div>
</template>

<script setup>
	import {
		ref, onMounted, onBeforeUnmount 
	} from "vue";
	import { useRouter } from "vue-router";

	import { errorMessage, searchStocks } from "@/api";
	import useAppStore from "@/stores/App";

	const router = useRouter();
	const appStore = useAppStore();

	const query = ref("");
	const suggestions = ref([
	]);
	const searchError = ref("");

	const isListVisible = ref(true);
	const selectedIndex = ref(-1);
	const hoveredIndex = ref(null);
	const inputRef = ref(null);


	// Suggestions open just below the 40px compact input
	const inputHeight = 40;

	// Only the newest search may update the list (typing fires several requests)
	let latestSearch = 0;

	function hideSuggestions()
	{
		isListVisible.value = false;
	}

	function clearSearch()
	{
		query.value = "";
		suggestions.value = [
		];
		selectedIndex.value = -1;
		hideSuggestions();
	}

	function navigateToStock(cik)
	{
		router.push(`/stock/${cik}`);
		clearSearch();
	}

	async function fetchSuggestions()
	{
		searchError.value = "";

		const q = (query.value ?? "").trim();

		if (!q)
		{
			suggestions.value = [
			];

			return;
		}

		if (!appStore.loggedIn)
		{
			searchError.value = "Log in to search stocks.";

			return;
		}

		isListVisible.value = true;

		const search = ++latestSearch;

		try
		{
			const results = await searchStocks(q);

			if (search === latestSearch)
			{
				suggestions.value = results;
			}
		}
		catch (error)
		{
			if (search === latestSearch)
			{
				searchError.value = errorMessage(error, "Failed to fetch suggestions.");
				suggestions.value = [
				];
			}
		}
	}

	function moveSelection(delta)
	{
		if (!suggestions.value.length) return;

		const nextIndex = selectedIndex.value + delta;

		if (nextIndex < 0)
		{
			selectedIndex.value = -1;
		}
		else
		{
			selectedIndex.value = nextIndex % suggestions.value.length;
		}
	}

	async function handleEnter()
	{
		if (!query.value) return;

		if (selectedIndex.value === -1)
		{
			// The server puts an exact ticker match first. Stocks are only added by the synchronizer, so an unknown
			// ticker is not created here.
			if (suggestions.value.length > 0)
			{
				navigateToStock(suggestions.value[0].cik);

				return;
			}

			searchError.value = `No stock found for "${query.value.trim().toUpperCase()}".`;
		}
		else
		{
			const selected = suggestions.value[selectedIndex.value];
			if (selected) navigateToStock(selected.cik);
		}
	}

	function handleClickOutside(event)
	{
		const inputEl = inputRef.value?.$el || inputRef.value;
		const listEl = inputEl?.nextElementSibling;

		if (
			inputEl &&
			!inputEl.contains(event.target) &&
			listEl &&
			!listEl.contains(event.target)
		)
		{
			hideSuggestions();
		}
	}

	onMounted(() =>
	{
		document.addEventListener("click", handleClickOutside);

		inputRef.value?.$el?.addEventListener("focus", () =>
		{
			isListVisible.value = true;
		});
	});

	onBeforeUnmount(() =>
	{
		document.removeEventListener("click", handleClickOutside);
	});
</script>
