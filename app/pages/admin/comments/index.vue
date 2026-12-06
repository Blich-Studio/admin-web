<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import { commentAuthorAvatar, commentAuthorInitial, commentAuthorLabel, type CommentAuthor } from '~/utils/comment-author'

type CommentStatus = 'pending' | 'approved' | 'rejected' | 'spam'
// A row of the gateway's admin moderation list: comments and replies alike.
interface ModeratedComment {
  id: string
  content: string
  status: CommentStatus
  createdAt: string
  parentId: string | null
  articleId: string | null
  projectId: string | null
  author: CommentAuthor
}

const api = useApi()
const authStore = useAuthStore()
const status = ref<CommentStatus>('pending')
const page = ref(1)
const data = ref<{ data: ModeratedComment[]; meta: { hasNext: boolean; total: number } }>()
const error = ref('')
const busy = ref(false)
async function load() {
  // Moderation is for admins only; the gateway refuses anyone else as well.
  if (!authStore.isAdmin) return
  busy.value = true
  error.value = ''
  try {
    data.value = await api.get('/comments/moderation', { status: status.value, page: page.value, limit: 20 })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Comments could not be loaded.'
  } finally {
    busy.value = false
  }
}
async function moderate(id: string, decision: CommentStatus) {
  busy.value = true
  try {
    await api.put('/comments/' + id, { status: decision })
    // The last row of a later page was moved out: step back so the page is not empty.
    if (data.value?.data.length === 1 && page.value > 1) page.value -= 1
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Moderation could not be saved.'
  } finally {
    busy.value = false
  }
}
watch(status, () => { page.value = 1; void load() })
onMounted(async () => {
  if (!authStore.isAdmin) {
    await navigateTo('/admin')
    return
  }
  await load()
})
</script>
<template>
  <section v-if="authStore.isAdmin" class="moderation">
    <h1>Comments</h1>
    <label>Status <select v-model="status" class="form-select" :disabled="busy">
      <option value="pending">Pending</option><option value="approved">Approved</option>
      <option value="rejected">Rejected</option><option value="spam">Spam</option>
    </select></label>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!busy && !data?.data.length">No comments in this queue.</p>
    <article v-for="entry in data?.data" :key="entry.id">
      <header class="author">
        <span class="author__avatar" aria-hidden="true">
          <img v-if="commentAuthorAvatar(entry.author)" :src="commentAuthorAvatar(entry.author) ?? undefined" alt="" referrerpolicy="no-referrer" loading="lazy">
          <template v-else>{{ commentAuthorInitial(entry.author.displayName) }}</template>
        </span>
        <h2>{{ entry.author.displayName }}</h2>
        <span :class="['kind', 'kind--' + commentAuthorLabel(entry.author).toLowerCase()]">{{ commentAuthorLabel(entry.author) }}</span>
        <span v-if="entry.parentId" class="kind kind--reply">Reply</span>
      </header>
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
.author { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-block-end: .5rem; }
.author h2 { margin: 0; font-size: 1.125rem; overflow-wrap: anywhere; }
.author__avatar { display: grid; place-items: center; flex: none; width: 2.25rem; height: 2.25rem; border: 1px solid; border-radius: 50%; overflow: hidden; font-weight: 600; }
.author__avatar img { width: 100%; height: 100%; object-fit: cover; }
.kind { border: 1px solid; border-radius: 9999px; padding: .125rem .625rem; font-size: .75rem; font-weight: 500; }
.kind--staff { font-weight: 700; }
.kind--reply { border-style: dashed; }
.actions { display: flex; flex-wrap: wrap; gap: .5rem; }
</style>
