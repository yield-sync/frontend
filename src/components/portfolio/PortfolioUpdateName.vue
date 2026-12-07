<template>
	<VForm @submit.prevent="submit" ref="formRef" class="rename">
		<VTextField
			v-model="nameModel"
			:rules="rules"
			label="Portfolio name"
			hide-details="auto"
			autofocus
			class="rename__field"
		/>

		<VBtn :loading="loading" color="primary" variant="flat" type="submit" class="rename__btn">Save</VBtn>
		<VBtn variant="text" class="rename__btn" @click="$emit('cancel')">Cancel</VBtn>
	</VForm>
</template>

<script setup>
	import { ref } from "vue";


	const emit = defineEmits([
		"submit",
		"cancel",
	]);

	const props = defineProps({
		id: String,
		name: String,
		loading: Boolean,
		rules: Array
	});

	const nameModel = ref(props.name);
	const formRef = ref();

	const submit = () =>
	{
		emit("submit", nameModel.value);
	};
</script>

<style scoped lang="scss">
	.rename {
		display: flex;
		gap: 8px;
		align-items: flex-start;
	}

	.rename__field {
		flex: 1;
	}

	.rename__btn {
		height: 48px !important;
	}
</style>
