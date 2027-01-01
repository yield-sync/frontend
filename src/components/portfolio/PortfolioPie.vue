<template>
	<section class="hud-panel pie">
		<div class="pie__head">
			<h2 class="hud-section-title">Breakdown</h2>

			<div class="hud-seg" role="group" aria-label="Slice by">
				<button type="button" :aria-pressed="sliceBy === 'sector'" @click="sliceBy = 'sector'">Sector</button>
				<button type="button" :aria-pressed="sliceBy === 'industry'" @click="sliceBy = 'industry'">Industry</button>
			</div>
		</div>

		<slot name="form" :view="sliceBy"/>

		<BreakdownGroup
			v-for="block in blocks"
			:key="`${sliceBy}-${block.title}`"
			:portfolio-id="portfolioId"
			:view="sliceBy"
			:items="block.items"
			:held="block.held"
			:title="block.title"
			:note="block.note"
			@targets-changed="emit('targets-changed')"
		/>

		<p v-if="isEmpty" class="hud-muted mt-3">
			Nothing to compare yet. Add holdings or set a target to see how your portfolio lines up.
		</p>

		<p v-if="hasUnpriced" class="hud-muted mt-3">
			Holdings without a price are left out of the actual percents.
		</p>

		<p v-if="!hasTargets" class="hud-muted mt-3">
			Set a {{ sliceBy }} target to see the target chart.
		</p>

		<p v-if="sliceBy === 'industry'" class="hud-muted mt-3">
			Industry targets are optional and are a percent of their sector. Clear one and press Update to remove it.
		</p>
	</section>
</template>

<script setup>
	import { computed, ref } from "vue";

	import BreakdownGroup from "@/components/portfolio/BreakdownGroup.vue";


	const props = defineProps({
		portfolioId: {
			type: [String, Number],
			required: true,
		},
		positions: {
			type: Array,
			required: true,
		},
		sectors: {
			type: Array,
			required: true,
		},
		industries: {
			type: Array,
			required: true,
		},
	});

	const emit = defineEmits(["targets-changed"]);

	const sliceBy = ref("sector");

	const toItem = (name, group) =>
	{
		return {
			label: name,
			name,
			value: Number(group.actual_percent),
			target: group.target_percent === null ? null : Number(group.target_percent),
		};
	};

	/** One block for sectors; for industries, one per sector */
	const blocks = computed(() =>
	{
		if (sliceBy.value === "sector")
		{
			// Nothing to split up until something held has a price
			const held = props.sectors.some((s) => Number(s.actual_percent) > 0);

			return [{ title: "", note: "", held, items: props.sectors.map((s) => toItem(s.sector, s)) }];
		}

		const sectorPercent = (name) => Number(props.sectors.find((s) => s.sector === name)?.actual_percent ?? 0);
		const names = [...new Set(props.industries.map((i) => i.sector))];

		names.sort((a, b) => sectorPercent(b) - sectorPercent(a) || a.localeCompare(b));

		return names.map((name) =>
		{
			return {
				title: name,
				note: `${sectorPercent(name).toFixed(2)}% of portfolio`,
				held: sectorPercent(name) > 0,
				items: props.industries.filter((i) => i.sector === name).map((i) => toItem(i.industry, i)),
			};
		});
	});

	const hasUnpriced = computed(() => props.positions.some((p) => p.price === null));

	const isEmpty = computed(() =>
	{
		return !blocks.value.some((block) => block.items.some((i) => i.value > 0 || i.target !== null));
	});

	const hasTargets = computed(() => blocks.value.some((block) => block.items.some((i) => i.target > 0)));
</script>

<style scoped lang="scss">
	.pie {
		margin-bottom: 24px;
	}

	.pie__head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-bottom: 16px;
	}
</style>
