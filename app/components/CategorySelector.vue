<script setup lang="ts">
const model = defineModel<string | null>()
const api = useApi()
const options = ref<{ id: string; name: string }[]>([])
const error = ref(false)
onMounted(async () => {
  try {
    options.value = await api.get('/public-content/categories')
  } catch {
    error.value = true
  }
})
</script>
<template>
  <label class="form-label">
    Primary category
    <select v-model="model" class="form-select">
      <option :value="null">Choose category</option>
      <option v-for="category in options" :key="category.id" :value="category.id">{{ category.name }}</option>
    </select>
    <span v-if="error" role="alert">Categories could not be loaded.</span>
  </label>
</template>
