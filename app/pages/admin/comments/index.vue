<script setup lang="ts">
interface ModeratedComment { id: string; content: string; user: { displayName: string }; createdAt: string; articleId?: string; projectId?: string }
const api = useApi()
const status = ref('pending')
const page = ref(1)
const data = ref<{ data: ModeratedComment[]; meta: { hasNext: boolean } }>()
const error = ref('')
const busy = ref(false)
async function load() {
  busy.value = true
  error.value = ''
  try {
    data.value = await api.get('/comments', { status: status.value, page: page.value, limit: 20 })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Comments could not be loaded.'
  } finally {
    busy.value = false
  }
}
async function moderate(id: string, decision: string) {
  busy.value = true
  try {
    await api.put('/comments/' + id, { status: decision })
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Moderation could not be saved.'
  } finally {
    busy.value = false
  }
}
watch(status, () => { page.value = 1; void load() })
onMounted(load)
</script>
<template>
  <section class="moderation">
    <h1>Comments</h1>
    <label>Status <select v-model="status" class="form-select" :disabled="busy">
      <option value="pending">Pending</option><option value="approved">Approved</option>
      <option value="rejected">Rejected</option><option value="spam">Spam</option>
    </select></label>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!busy && !data?.data.length">No comments in this queue.</p>
    <article v-for="entry in data?.data" :key="entry.id">
      <h2>{{ entry.user.displayName }}</h2>
      <time :datetime="entry.createdAt">{{ new Date(entry.createdAt).toLocaleString() }}</time>
      <NuxtLink v-if="entry.articleId" :to="'/admin/articles/' + entry.articleId">Article</NuxtLink>
      <NuxtLink v-else-if="entry.projectId" :to="'/admin/projects/' + entry.projectId">Project</NuxtLink>
      <p>{{ entry.content }}</p>
      <div class="actions">
        <button v-if="status !== 'approved'" class="btn btn--primary" :disabled="busy" @click="moderate(entry.id, 'approved')">Approve</button>
        <button v-if="status !== 'rejected'" class="btn btn--secondary" :disabled="busy" @click="moderate(entry.id, 'rejected')">Reject</button>
        <button v-if="status !== 'spam'" class="btn btn--secondary" :disabled="busy" @click="moderate(entry.id, 'spam')">Mark as spam</button>
      </div>
    </article>
    <nav v-if="page > 1 || data?.meta.hasNext" aria-label="Moderation pages" class="actions">
      <button v-if="page > 1" class="btn btn--secondary" :disabled="busy" @click="page--; load()">Previous</button>
      <button v-if="data?.meta.hasNext" class="btn btn--secondary" :disabled="busy" @click="page++; load()">Next</button>
    </nav>
  </section>
</template>
<style scoped>
.moderation { display: grid; gap: 1rem; max-width: 48rem; }
article { border: 1px solid; border-radius: .5rem; padding: 1rem; }
article p { white-space: pre-wrap; overflow-wrap: anywhere; }
article a { margin-inline-start: .5rem; }
.actions { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
