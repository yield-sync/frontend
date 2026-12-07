<template>
	<div
		class="drift-gauge"
		role="meter"
		aria-valuemin="0"
		aria-valuemax="100"
		:aria-valuenow="allocatedClamped"
		:aria-label="label"
	>
		<div class="drift-gauge__fill" :style="{ width: `${fill}%` }"></div>
		<div class="drift-gauge__over" :style="{ left: `${target ?? 0}%`, width: `${over}%` }"></div>
		<div class="drift-gauge__under" :style="{ left: `${allocatedClamped}%`, width: `${under}%` }"></div>
		<div v-if="target !== null" class="drift-gauge__target" :style="{ left: `${target}%` }"></div>
	</div>
</template>

<script setup lang="ts">
	/**
	* 0-100% track. Cyan fill up to the target, flare for the part over it, dashed amber for the shortfall under it,
	* lavender tick at the target.
	*/
	import { computed } from "vue";


	const props = withDefaults(
		defineProps<{
			allocated: number;
			target?: number | null;
			label?: string;
		}>(),
		{
			target: null,
			label: "",
		}
	);

	const allocatedClamped = computed(() =>
	{
		return Math.min(Math.max(Number(props.allocated), 0), 100);
	});

	const fill = computed(() =>
	{
		return props.target === null ? allocatedClamped.value : Math.min(allocatedClamped.value, props.target);
	});

	const over = computed(() =>
	{
		return props.target === null ? 0 : Math.max(allocatedClamped.value - props.target, 0);
	});

	const under = computed(() =>
	{
		return props.target === null ? 0 : Math.max(props.target - allocatedClamped.value, 0);
	});
</script>

<style scoped lang="scss">
	$ease: cubic-bezier(0.2, 0.8, 0.2, 1);

	// Quarter graticule on the track
	.drift-gauge {
		position: relative;
		height: 10px;
		background:
			linear-gradient(90deg, transparent calc(25% - 1px), rgba($fog, 0.35) calc(25% - 1px), rgba($fog, 0.35) 25%, transparent 25%),
			linear-gradient(90deg, transparent calc(50% - 1px), rgba($fog, 0.35) calc(50% - 1px), rgba($fog, 0.35) 50%, transparent 50%),
			linear-gradient(90deg, transparent calc(75% - 1px), rgba($fog, 0.35) calc(75% - 1px), rgba($fog, 0.35) 75%, transparent 75%),
			$hull-raised;
	}

	.drift-gauge__fill,
	.drift-gauge__over,
	.drift-gauge__under {
		position: absolute;
		top: 0;
		bottom: 0;
		transition: width 0.7s $ease, left 0.7s $ease;
	}

	.drift-gauge__fill {
		left: 0;
		background: $sonar;
		box-shadow: 0 0 12px rgba($sonar, 0.45);
	}

	.drift-gauge__over {
		background: $flare;
		box-shadow: 0 0 12px rgba($flare, 0.45);
	}

	.drift-gauge__under {
		border: 1px dashed $amber;
		background: rgba($amber, 0.08);
	}

	// Collapse the segments cleanly when they are zero-width
	.drift-gauge__over[style*="width: 0%"],
	.drift-gauge__under[style*="width: 0%"] {
		border-width: 0;
		box-shadow: none;
	}

	.drift-gauge__target {
		position: absolute;
		top: -6px;
		bottom: -6px;
		width: 2px;
		margin-left: -1px;
		background: $lavender;
		box-shadow: 0 0 8px $lavender;
		transition: left 0.7s $ease;
	}
</style>
