<script setup lang="ts">
interface RecordValue { id: string; title?: string; name?: string; slug?: string; version?: string; status?: string; type?: string; [key: string]: unknown }
interface Field { key: string; label: string; kind?: 'text' | 'number' | 'textarea' | 'select' | 'reference' | 'multireference' | 'lines' | 'json'; source?: string; types?: string[]; options?: string[]; required?: boolean; hint?: string }
const api = useApi()
const name: Field = { key: 'name', label: 'Name', required: true }
const slug: Field = { key: 'slug', label: 'Slug', required: true }
const status: Field = { key: 'status', label: 'Publication status', kind: 'select', options: ['draft', 'published'], required: true }
const description: Field = { key: 'description', label: 'Description', kind: 'textarea', required: true }
const seo: Field = { key: 'seo', label: 'SEO metadata', kind: 'json', hint: 'Optional JSON fields: title, description, canonicalUrl, noIndex, socialImage (url, alt, caption).' }
const cover: Field = { key: 'cover', label: 'Cover media', kind: 'json', hint: 'JSON object with url, alt and optional caption. Upload and copy URLs from Media.' }
const definitions: Record<string, { label: string; fields: Field[] }> = {
  categories: { label: 'Categories', fields: [name, slug, description, { key: 'displayOrder', label: 'Display order', kind: 'number' }, seo] },
  series: { label: 'Series', fields: [name, slug, description, status, cover, seo] },
  pages: { label: 'Pages', fields: [
    { key: 'title', label: 'Title', required: true }, slug, status,
    { key: 'introduction', label: 'Introduction', kind: 'textarea' },
    { key: 'eyebrow', label: 'Short label above heading' }, { key: 'body', label: 'Body (Markdown)', kind: 'textarea' }, cover,
    { key: 'sections', label: 'Sections', kind: 'json', hint: 'JSON list of objects with title and body.' },
    { key: 'actions', label: 'Calls to action', kind: 'json', hint: 'JSON list of objects with label and url.' }, seo,
  ] },
  settings: { label: 'Site settings', fields: [
    name, { key: 'tagline', label: 'Tagline' }, { ...description, required: false },
    { key: 'footerTitle', label: 'Footer heading' }, { key: 'footerDescription', label: 'Footer description' },
    { key: 'contactEmail', label: 'Contact email' },
    { key: 'links', label: 'Social and contact links', kind: 'json', hint: 'JSON list of objects with label, url and optional description.' },
    { ...cover, key: 'logo', label: 'Logo' }, seo,
  ] },
  builds: { label: 'Game builds', fields: [
    { key: 'projectId', label: 'Game', kind: 'reference', source: 'projects', types: ['game'], required: true },
    { key: 'version', label: 'Build version', required: true },
    { key: 'platform', label: 'Platform', kind: 'select', options: ['web', 'macos', 'windows', 'linux', 'other'], required: true },
    status, { key: 'releasedAt', label: 'Release date (YYYY-MM-DD)' },
    { key: 'playableUrl', label: 'Play URL' }, { key: 'downloadUrl', label: 'Download URL' },
    { key: 'releaseNotes', label: 'Release notes', kind: 'textarea' },
  ] },
  articles: { label: 'Article relationships and SEO', fields: [
    { key: 'categoryId', label: 'Primary category', kind: 'reference', source: 'categories' },
    { key: 'seriesId', label: 'Series', kind: 'reference', source: 'series' },
    { key: 'seriesOrder', label: 'Order in series', kind: 'number' },
    { key: 'projectIds', label: 'Related projects and challenges', kind: 'multireference', source: 'projects' },
    cover, seo,
  ] },
  projects: { label: 'Game and challenge details', fields: [
    { key: 'challengeId', label: 'Parent challenge', kind: 'reference', source: 'projects', types: ['challenge'] },
    { key: 'challengeOrder', label: 'Order in challenge', kind: 'number' },
    { key: 'target', label: 'Challenge target', kind: 'number' },
    { key: 'lifecycle', label: 'Lifecycle', kind: 'select', options: ['planned', 'in-progress', 'in-development', 'completed', 'released', 'archived'] },
    { key: 'technologies', label: 'Technologies', kind: 'lines' },
    { key: 'objectives', label: 'Learning objectives', kind: 'lines' },
    { key: 'genres', label: 'Genres', kind: 'lines' },
    { key: 'startedAt', label: 'Start date (YYYY-MM-DD)' },
    { key: 'releasedAt', label: 'Release date (YYYY-MM-DD)' }, cover,
    { key: 'screenshots', label: 'Screenshots', kind: 'json', hint: 'JSON list of objects with url, alt and optional caption. Upload files through Media.' }, seo,
  ] },
}
const route = useRoute()
const initialKind = typeof route.query.kind === 'string' ? route.query.kind : ''
const kind = ref(Object.hasOwn(definitions, initialKind) ? initialKind : 'categories')
const records = ref<RecordValue[]>([])
const sources = ref<Record<string, RecordValue[]>>({})
const selected = ref(typeof route.query.id === 'string' ? route.query.id : '')
const values = ref<Record<string, string | string[]>>({})
const busy = ref(false)
const error = ref('')
const notice = ref('')
const model = computed(() => definitions[kind.value])
const metadata = computed(() => kind.value === 'articles' || kind.value === 'projects')
const fields = computed(() => {
  const type = records.value.find(row => row.id === selected.value)?.type
  return model.value?.fields.filter(field => {
    if (kind.value !== 'projects') return true
    if (field.key === 'target') return type === 'challenge'
    if (field.key === 'challengeId' || field.key === 'challengeOrder') return type === 'game'
    return true
  }) || []
})

function options(field: Field) {
  return (sources.value[field.source || ''] || []).filter(row => !field.types || field.types.includes(row.type || ''))
}

function label(row: RecordValue) {
  return row.title || row.name || row.version || row.slug || row.id
}

function loadForm() {
  const record = kind.value === 'settings' ? records.value[0] : records.value.find(row => row.id === selected.value)
  values.value = {}
  for (const field of fields.value) {
    const column = field.key.replace(/[A-Z]/g, char => '_' + char.toLowerCase())
    const value = record?.[column]
    values.value[field.key] = field.kind === 'multireference' ? Array.isArray(value) ? value : []
      : value == null ? field.key === 'status' ? 'draft' : ''
        : field.kind === 'json' ? JSON.stringify(value, null, 2)
          : field.kind === 'lines' && Array.isArray(value) ? value.join('\n') : String(value)
  }
}

async function load() {
  busy.value = true
  error.value = ''
  const section = kind.value
  try {
    const requested = [...new Set((model.value?.fields || []).flatMap(field => field.source ? [field.source] : []))]
    const [items, ...references] = await Promise.all([section, ...requested].map(key => api.get<RecordValue[]>('/editorial/' + key)))
    if (section !== kind.value) return
    records.value = items || []
    sources.value = Object.fromEntries(requested.map((key, idx) => [key, references[idx] || []]))
    if (!records.value.some(row => row.id === selected.value)) selected.value = metadata.value ? records.value[0]?.id || '' : ''
    loadForm()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Content could not be loaded.'
  } finally {
    busy.value = false
  }
}

async function save() {
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    const body: Record<string, unknown> = {}
    for (const field of fields.value) {
      const value = values.value[field.key]
      if (field.kind === 'multireference') body[field.key] = value
      else if (field.kind === 'lines') body[field.key] = String(value || '').split('\n').map(line => line.trim()).filter(Boolean)
      else if (field.kind === 'json') {
        if (value) {
          try { body[field.key] = JSON.parse(String(value)) as unknown }
          catch { throw new Error('Invalid JSON in ' + field.label) }
        } else body[field.key] = ['links', 'sections', 'actions'].includes(field.key) ? [] : field.key === 'seo' ? {} : null
      } else if (value) body[field.key] = field.kind === 'number' ? Number(value) : String(value).trim()
      else if (metadata.value || ['introduction', 'body', 'eyebrow', 'tagline', 'footerTitle', 'footerDescription', 'contactEmail', 'releasedAt', 'playableUrl', 'downloadUrl', 'releaseNotes'].includes(field.key) || kind.value === 'settings' && field.key === 'description') body[field.key] = null
      else if (field.key === 'displayOrder') body[field.key] = 0
    }
    if (metadata.value) await api.put('/editorial/metadata/' + kind.value + '/' + selected.value, body)
    else if (selected.value && kind.value !== 'settings') await api.put('/editorial/' + kind.value + '/' + selected.value, body)
    else {
      const created = await api.post<RecordValue>('/editorial/' + kind.value, body)
      selected.value = created.id
    }
    notice.value = 'Saved.'
    await load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Content could not be saved.'
  } finally {
    busy.value = false
  }
}

watch(kind, () => { selected.value = ''; records.value = []; notice.value = ''; void load() })
onMounted(load)
</script>

<template>
  <div class="admin-content">
  <section class="editorial-admin">
    <div class="page-header"><h1 class="page-header__title">Editorial content</h1></div>
    <label>Content type
      <select v-model="kind" class="form-select" :disabled="busy">
        <option v-for="(definition, key) in definitions" :key="key" :value="key">{{ definition.label }}</option>
      </select>
    </label>
    <label v-if="kind !== 'settings'">Record
      <select v-model="selected" class="form-select" :disabled="busy" @change="loadForm">
        <option v-if="!metadata" value="">New record</option>
        <option v-for="row in records" :key="row.id" :value="row.id">{{ label(row) }}{{ row.status ? ' · ' + row.status : '' }}</option>
      </select>
    </label>
    <p v-if="kind === 'pages'">Studio page slots use home, projects, blog, about and contact.</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
    <p v-if="metadata && !selected">Create a record in Articles or Projects first.</p>
    <form v-else @submit.prevent="save">
      <label v-for="field in fields" :key="field.key">
        {{ field.label }}
        <small v-if="field.hint">{{ field.hint }}</small>
        <select v-if="field.kind === 'reference' || field.kind === 'select'" v-model="values[field.key]" class="form-select" :required="field.required">
          <option value="">Choose</option>
          <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
          <option v-for="row in options(field)" :key="row.id" :value="row.id">{{ label(row) }}</option>
        </select>
        <select v-else-if="field.kind === 'multireference'" v-model="values[field.key]" class="form-select" multiple size="6">
          <option v-for="row in options(field)" :key="row.id" :value="row.id">{{ label(row) }}</option>
        </select>
        <textarea v-else-if="['textarea', 'lines', 'json'].includes(field.kind || '')" v-model="values[field.key]" class="form-input" rows="4" :required="field.required" />
        <input v-else v-model="values[field.key]" class="form-input" :type="field.kind === 'number' ? 'number' : 'text'" :required="field.required">
      </label>
      <button class="btn btn--primary" :disabled="busy">Save</button>
    </form>
  </section>
  </div>
</template>
<style scoped>
.editorial-admin { display: grid; gap: 1rem; max-width: 48rem; }
label, form { display: grid; gap: .5rem; }
form { gap: 1rem; }
button { justify-self: start; }
</style>
