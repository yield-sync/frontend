<template>
	<VDialog :max-width="maxWidth ?? 420">
		<div class="hud-panel hud-panel--accent dialog" role="alertdialog" :aria-label="title">
			<h2 class="dialog__title">{{ title }}</h2>
			<p class="hud-muted dialog__message">{{ message }}</p>
			<p v-if="warning" class="hud-alert">{{ warning }}</p>

			<div class="dialog__actions">
				<VBtn variant="text" @click="$emit('cancel')">Cancel</VBtn>
				<VBtn color="error" variant="flat" @click="$emit('confirm')">{{ confirmText }}</VBtn>
			</div>
		</div>
	</VDialog>
</template>

<script setup lang="ts">
	defineProps<{
		title: string;
		message: string;
		warning?: string;
		confirmText: string;
		maxWidth?: string;
		color?: string;
	}>();

	defineEmits([
		"cancel",
		"confirm",
	]);
</script>

<style scoped lang="scss">
	.dialog {
		padding: 28px;
	}

	.dialog__title {
		font-size: 1.25rem;
		font-weight: 600;
		margin-bottom: 8px;
	}

	.dialog__message {
		margin-bottom: 24px;
	}

	.dialog__actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
