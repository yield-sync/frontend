<template>
	<div class="search-box" ref="wrapperRef">
		<VTextField
			v-model="query"
			@keydown.esc.prevent="isListVisible = false"
			@keydown.down.prevent="moveSelection(1)"
			@keydown.up.prevent="moveSelection(-1)"
			@keydown.enter.prevent="handleEnter"
			@update:modelValue="fetchSuggestions"
			placeholder="Search crypto, Enter to search CoinGecko"
			aria-label="Search crypto"
			prepend-inner-icon="mdi-magnify"
			ref="inputRef"
			hide-details
			density="compact"
			autocomplete="off"
			spellcheck="false"
		/>

		<div v-if="searchError && isListVisible" class="search-box__list search-box__empty">{{ searchError }}</div>

		<div
			v-else-if="suggestions.length && isListVisible"
			class="search-box__list"
			role="listbox"
		>
			<div
				v-for="(item, index) in suggestions"
				:key="item.id"
				class="search-box__row"
				role="option"
				:aria-selected="index === selectedIndex"
				:class="{ 'is-active': index === selectedIndex || index === hoveredIndex }"
				@mouseenter="hoveredIndex = index"
				@mouseleave="hoveredIndex = null"
				@mousedown.prevent="navigateTo(`/cryptocurrency/${item.id}`)"
			>
				<span class="hud-ticker search-box__ticker">{{ item.symbol.toUpperCase() }}</span>
				<span class="search-box__name">{{ item.name }}</span>
				<span class="search-box__meta hud-muted">{{ item.id }}</span>
			</div>
		</div>
	</div>
</template>

<script setup>
	import {
		ref, onMounted, onBeforeUnmount 
	} from "vue";
	import { useRouter } from "vue-router";
	import { errorMessage, searchCryptocurrencies } from "@/api";

	const router = useRouter();

	const query = ref("");
	const suggestions = ref([
	]);

	const searchError = ref("");
	const selectedIndex = ref(-1);
	const hoveredIndex = ref(null);
	const isListVisible = ref(true);
	const inputRef = ref(null);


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

		isListVisible.value = true;

		const search = ++latestSearch;

		try
		{
			const results = await searchCryptocurrencies(q);

			if (search === latestSearch)
			{
				suggestions.value = results;
			}
		}
		catch (err)
		{
			console.error("Error fetching suggestions:", err);

			if (search === latestSearch)
			{
				searchError.value = errorMessage(err);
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

	function navigateTo(path)
	{
		router.push(path);
		clearSearch();
	}

	async function handleEnter()
	{
		if (selectedIndex.value === -1)
		{
			// No selection; go to search page for raw query
			if (query.value.trim())
			{
				navigateTo(`/search-cryptocurrency/${query.value.trim()}`);
			}
		}
		else
		{
			// Navigate to selected cryptocurrency
			const selected = suggestions.value[selectedIndex.value];
			if (selected)
			{
				navigateTo(`/cryptocurrency/${selected.id}`);
			}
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
			isListVisible.value = false;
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
