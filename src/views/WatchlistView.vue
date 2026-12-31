<template>
	<div class="page">
		<div v-if="loading" class="hud-muted py-12 text-center">Loading…</div>

		<p v-else-if="!detail" class="hud-alert" role="alert">{{ requestError || "Watchlist not found." }}</p>

		<template v-else>
			<VForm class="head" @submit.prevent="rename">
				<VTextField v-model="name" label="List name" hide-details maxlength="255"/>
				<VBtn type="submit" variant="outlined" color="primary">Rename</VBtn>
				<VBtn variant="text" color="error" @click="confirmDelete = true">Delete</VBtn>
			</VForm>

			<p v-if="requestError" class="hud-alert mb-4" role="alert">{{ requestError }}</p>

			<section v-if="detail.assets.length > 0" class="hud-panel table-wrap">
				<table class="hud-table">
					<thead>
						<tr>
							<th>Symbol</th>
							<th>Name</th>
							<th>Sector</th>
							<th class="num">Price</th>
							<th v-for="i in intervals" :key="i.minutes" class="num">{{ i.label }}</th>
							<th></th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="a in detail.assets" :key="a.asset_id">
							<td class="hud-num">{{ a.symbol ? a.symbol.toUpperCase() : "" }}</td>
							<td><RouterLink :to="link(a)">{{ a.name }}</RouterLink></td>
							<td class="hud-muted">{{ a.sector }}</td>
							<td class="num hud-num">{{ price(a.price) }}</td>
							<td
								v-for="i in intervals"
								:key="i.minutes"
								class="num hud-num"
								:class="changeClass(a.changes?.[i.minutes])"
							>
								{{ percent(a.changes?.[i.minutes]) }}
							</td>
							<td class="num">
								<VBtn
									icon="mdi-close"
									size="x-small"
									variant="text"
									:aria-label="`Remove ${a.name}`"
									@click="remove(a)"
								/>
							</td>
						</tr>
					</tbody>
				</table>
			</section>

			<p v-else class="hud-muted">Nothing here yet. Use the Watch button on a stock or coin page.</p>

			<ConfirmDialog
				v-model="confirmDelete"
				title="Delete watchlist?"
				:message="`${detail.watchlist.name} will be deleted.`"
				confirmText="Delete"
				@cancel="confirmDelete = false"
				@confirm="destroy"
			/>
		</template>
	</div>
</template>

<script setup>
	import { onMounted, ref } from "vue";
	import { useRoute, useRouter } from "vue-router";

	import { deleteWatchlist, errorMessage, getWatchlist, removeFromWatchlist, renameWatchlist } from "@/api";
	import ConfirmDialog from "@/components/portfolio/ConfirmDialog.vue";


	const route = useRoute();
	const router = useRouter();

	const detail = ref(null);
	const loading = ref(true);
	const name = ref("");
	const requestError = ref("");
	const confirmDelete = ref(false);

	/** The same intervals as the stock chart, in minutes */
	const intervals = [
		{ minutes: 1, label: "1m" },
		{ minutes: 3, label: "3m" },
		{ minutes: 5, label: "5m" },
		{ minutes: 15, label: "15m" },
		{ minutes: 60, label: "1h" },
		{ minutes: 1440, label: "1d" },
	];

	const price = (value) =>
	{
		if (value === null || value === undefined) return "—";

		return Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
	};

	const percent = (value) =>
	{
		if (value === null || value === undefined) return "—";

		return `${value > 0 ? "+" : ""}${Number(value).toFixed(2)}%`;
	};

	const changeClass = (value) =>
	{
		if (!value) return "";

		return value > 0 ? "text-up" : "text-down";
	};

	const link = (asset) =>
	{
		return asset.type === "security" ? `/stock/${asset.cik}` : `/cryptocurrency/${asset.coingecko_id}`;
	};

	const rename = async () =>
	{
		requestError.value = "";

		try
		{
			detail.value.watchlist = await renameWatchlist(route.params.id, name.value);
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	const remove = async (asset) =>
	{
		requestError.value = "";

		try
		{
			await removeFromWatchlist(route.params.id, asset.asset_id);

			detail.value.assets = detail.value.assets.filter((a) => a.asset_id !== asset.asset_id);
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	const destroy = async () =>
	{
		confirmDelete.value = false;

		try
		{
			await deleteWatchlist(route.params.id);

			router.push("/watchlist");
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}
	};

	onMounted(async () =>
	{
		try
		{
			detail.value = await getWatchlist(route.params.id);
			name.value = detail.value.watchlist.name;
		}
		catch (error)
		{
			requestError.value = errorMessage(error);
		}

		loading.value = false;
	});
</script>

<style scoped lang="scss">
	.page {
		max-width: $page-width;
		margin: 0 auto;
		padding: 40px 24px 0;
	}

	.head {
		display: flex;
		gap: 12px;
		align-items: center;
		margin-bottom: 24px;
	}

	.table-wrap {
		overflow-x: auto;
	}
</style>
