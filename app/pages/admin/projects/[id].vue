<script setup lang="ts">
import { useEditorState } from '~/composables/useEditorState'
import { useAuthStore } from '~/stores/auth'
import { useProjectsStore } from '~/stores/projects'
import type { ProjectChannel, ProjectLicense, ProjectPlatform, Tag } from '~/types/api'
definePageMeta({ key: route => route.path })

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()

const projectId = computed(() => route.params.id as string)

// Form state
const form = reactive({
  title: '',
  slug: '',
  type: 'other' as 'game' | 'engine' | 'tool' | 'animation' | 'artwork' | 'other' | 'experiment' | 'prototype' | 'challenge',
  shortDescription: '' as string | null,
  description: '',
  coverImageUrl: null as string | null,
  galleryUrls: [] as string[],
  channel: null as ProjectChannel | null,
  platform: null as ProjectPlatform | null,
  externalUrl: null as string | null,
  embedUrl: null as string | null,
  license: null as ProjectLicense | null,
  archiveUrl: null as string | null,
  githubUrl: null as string | null,
  itchioUrl: null as string | null,
  steamUrl: null as string | null,
  youtubeUrl: null as string | null,
  status: 'draft' as 'draft' | 'published' | 'archived',
  featured: false,
  tags: [] as string[],
})

const projectTypes = [
  { value: 'game', label: 'Game' },
  { value: 'engine', label: 'Engine' },
  { value: 'tool', label: 'Tool' },
  { value: 'animation', label: 'Animation' },
  { value: 'artwork', label: 'Artwork' },
  { value: 'other', label: 'Other' },
  { value: 'experiment', label: 'Experiment' },
  { value: 'prototype', label: 'Prototype' },
  { value: 'challenge', label: 'Challenge' },
]

const projectChannels: { value: ProjectChannel; label: string }[] = [
  { value: 'sound', label: 'Sound' },
  { value: 'motion', label: 'Motion' },
  { value: 'play', label: 'Play' },
]

const projectPlatforms: { value: ProjectPlatform; label: string }[] = [
  { value: 'soundcloud', label: 'SoundCloud' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'dailymotion', label: 'Dailymotion' },
  { value: 'vimeo', label: 'Vimeo' },
  { value: 'peertube', label: 'PeerTube' },
  { value: 'itchio', label: 'itch.io' },
  { value: 'steam', label: 'Steam' },
  { value: 'internet_archive', label: 'Internet Archive' },
  { value: 'github', label: 'GitHub' },
  { value: 'codeberg', label: 'Codeberg' },
  { value: 'other', label: 'Other' },
]

const projectLicenses: { value: ProjectLicense; label: string }[] = [
  { value: 'cc0-1.0', label: 'CC0 1.0' },
  { value: 'cc-by-4.0', label: 'CC BY 4.0' },
  { value: 'cc-by-sa-4.0', label: 'CC BY-SA 4.0' },
  { value: 'cc-by-nc-4.0', label: 'CC BY-NC 4.0' },
  { value: 'cc-by-nc-sa-4.0', label: 'CC BY-NC-SA 4.0' },
  { value: 'mit', label: 'MIT' },
  { value: 'apache-2.0', label: 'Apache 2.0' },
  { value: 'gpl-3.0', label: 'GPL 3.0' },
  { value: 'proprietary', label: 'All rights reserved' },
  { value: 'other', label: 'Other' },
]

const errors = ref<Record<string, string>>({})
const isSaving = ref(false)
const { snapshot, isDirty, savedStatus, savedSlug, stateLabel, markLoaded, acknowledge, permitNavigation } = useEditorState(form, isSaving, true)
const loadError = ref<string | null>(null)
const isLoading = ref(true)
const saveMessage = ref<{ type: 'success' | 'error'; text: string } | null>(null)

// Load project
const loadProject = async () => {
  isLoading.value = true
  loadError.value = null
  try {
    const project = await projectsStore.fetchProject(projectId.value)
    form.title = project.title ?? ''
    form.slug = project.slug ?? ''
    form.type = (project.type ?? 'other') as 'game' | 'engine' | 'tool' | 'animation' | 'artwork' | 'other' | 'experiment' | 'prototype' | 'challenge'
    form.shortDescription = project.shortDescription ?? ''
    form.description = project.description ?? ''
    form.coverImageUrl = project.coverImageUrl ?? null
    form.galleryUrls = project.galleryUrls ?? []
    form.channel = project.channel ?? null
    form.platform = project.platform ?? null
    form.externalUrl = project.externalUrl ?? null
    form.embedUrl = project.embedUrl ?? null
    form.license = project.license ?? null
    form.archiveUrl = project.archiveUrl ?? null
    form.githubUrl = project.githubUrl ?? null
    form.itchioUrl = project.itchioUrl ?? null
    form.steamUrl = project.steamUrl ?? null
    form.youtubeUrl = project.youtubeUrl ?? null
    form.status = (project.status ?? 'draft') as 'draft' | 'published' | 'archived'
    form.featured = project.featured ?? false
    form.tags = (project.tags ?? []).map((t: Tag) => t.name)
    markLoaded()
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Unable to load this project. Please try again.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadProject)

// Validate form
const validate = (): boolean => {
  errors.value = {}

  const title = form.title?.trim() ?? ''
  const slug = form.slug?.trim() ?? ''
  const description = form.description?.trim() ?? ''
  const shortDescription = form.shortDescription?.trim() ?? ''

  if (!title) {
    errors.value.title = 'Title is required'
  } else if (title.length > 200) {
    errors.value.title = 'Title must be less than 200 characters'
  }

  if (!slug) {
    errors.value.slug = 'Slug is required'
  } else if (slug.length > 100) {
    errors.value.slug = 'Slug must be less than 100 characters'
  } else if (!/^[a-z0-9-]+$/.test(slug)) {
    errors.value.slug = 'Slug can only contain lowercase letters, numbers, and hyphens'
  }

  if (!description) {
    errors.value.description = 'Description is required'
  }

  if (shortDescription && shortDescription.length > 500) {
    errors.value.shortDescription = 'Short description must be less than 500 characters'
  }

  // Validate URLs if provided
  const urlFields = [
    'externalUrl',
    'embedUrl',
    'archiveUrl',
    'githubUrl',
    'itchioUrl',
    'steamUrl',
    'youtubeUrl',
  ] as const
  for (const field of urlFields) {
    const value = form[field]
    if (value && value.trim()) {
      try {
        new URL(value.trim())
      } catch {
        errors.value[field] = 'Must be a valid URL'
      }
    }
  }

  return Object.keys(errors.value).length === 0
}

// Save project
const saveProject = async (publish = false) => {
  if (isSaving.value || isDeleting.value || !validate()) return

  isSaving.value = true
  saveMessage.value = null
  const submitted = snapshot()

  try {
    const data = {
      ...submitted,
      status: publish ? 'published' as const : form.status,
    }

    const saved = await projectsStore.updateProject(projectId.value, data)
    acknowledge(submitted, { status: saved.status ?? data.status, slug: saved.slug })
    saveMessage.value = {
      type: 'success',
      text: isDirty.value ? 'Saved. Newer edits still need saving.' : publish ? 'Project published!' : 'Changes saved',
    }
  } catch (error) {
    saveMessage.value = {
      type: 'error',
      text: error instanceof Error ? error.message : 'Failed to save project',
    }
  } finally {
    isSaving.value = false
  }
}

// Delete project
const showDeleteConfirm = ref(false)
const isDeleting = ref(false)

const deleteProject = async () => {
  if (isSaving.value || isDeleting.value) return
  isDeleting.value = true
  try {
    await projectsStore.deleteProject(projectId.value)
    permitNavigation('/admin/projects')
    await router.push('/admin/projects')
  } catch (error) {
    saveMessage.value = {
      type: 'error',
      text: error instanceof Error ? error.message : 'Failed to delete project',
    }
    showDeleteConfirm.value = false
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div class="admin-content">
    <!-- Loading State -->
    <div v-if="isLoading" class="loading-spinner">
      <div class="loading-spinner__icon" />
    </div>

    <div v-else-if="loadError" class="admin-card" role="alert">
      <div class="admin-card__body"><p>{{ loadError }}</p><button class="btn btn--primary" @click="loadProject">Try again</button><NuxtLink to="/admin/projects" class="btn btn--ghost">Back to Projects</NuxtLink></div>
    </div>
    <template v-else>
      <div class="page-header">
        <div>
          <NuxtLink to="/admin/projects" class="btn btn--ghost btn--sm" style="margin-bottom: 0.5rem;">
            <Icon name="lucide:arrow-left" />
            Back to Projects
          </NuxtLink>
          <h1 class="page-header__title">Edit Project</h1>
        </div>
        <div class="page-header__actions">
        <NuxtLink v-if="auth.isAdmin" :to="{ path: '/admin/editorial', query: { kind: 'projects', id: projectId } }" class="btn btn--secondary">
          Editorial metadata
        </NuxtLink>
          <button
            class="btn btn--ghost"
            style="color: #ef4444;"
            :disabled="isSaving || isDeleting"
            @click="showDeleteConfirm = true"
          >
            <Icon name="lucide:trash-2" />
            Delete
          </button>
          <button
            class="btn btn--secondary"
            :disabled="isSaving || isDeleting"
            @click="saveProject(false)"
          >
            <Icon v-if="isSaving" name="lucide:loader-2" class="icon" style="animation: spin 1s linear infinite;" />
            Save
          </button>
          <button
            v-if="form.status !== 'published'"
            class="btn btn--primary"
            :disabled="isSaving || isDeleting"
            @click="saveProject(true)"
          >
            <Icon v-if="isSaving" name="lucide:loader-2" class="icon" style="animation: spin 1s linear infinite;" />
            <Icon v-else name="lucide:send" />
            Publish
          </button>
        </div>
      </div>

      <EditorSaveStatus :label="stateLabel" :dirty="isDirty" :saved-status="savedStatus" :saved-slug="savedSlug" section="projects" />

      <!-- Save Message -->
      <div
        v-if="saveMessage"
        :role="saveMessage.type === 'error' ? 'alert' : 'status'"
        :class="['toast', `toast--${saveMessage.type}`]"
        style="margin-bottom: 1rem;"
      >
        <Icon :name="saveMessage.type === 'success' ? 'lucide:check-circle' : 'lucide:alert-circle'" />
        <span class="toast__message">{{ saveMessage.text }}</span>
      </div>

      <fieldset class="article-editor editor-fields" aria-label="Projects editor" :disabled="isSaving || isDeleting">
        <!-- Main Content -->
        <div class="article-editor__main">
          <!-- Basic Info -->
          <div class="admin-card">
            <div class="admin-card__body">
              <div class="form-group">
                <label class="form-group__label" for="editor-title">Title <span class="required">*</span></label>
                <input
                  id="editor-title"
                  v-model="form.title"
                  type="text"
                  class="form-input"
                  :class="{ 'form-input--error': errors.title }"
                  placeholder="Enter project title..."
                >
                <p v-if="errors.title" class="form-group__error">{{ errors.title }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-slug">Slug <span class="required">*</span></label>
                <input
                  id="editor-slug"
                  v-model="form.slug"
                  type="text"
                  class="form-input"
                  :class="{ 'form-input--error': errors.slug }"
                  placeholder="project-slug"
                >
                <p v-if="errors.slug" class="form-group__error">{{ errors.slug }}</p>
                <p v-else class="form-group__help">URL: /projects/{{ form.slug || 'project-slug' }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-shortDescription">Short Description</label>
              <textarea
                id="editor-shortDescription"
                  v-model="form.shortDescription"
                class="form-textarea"
                placeholder="Brief summary for listings (optional)..."
                rows="2"
              />
              <p v-if="errors.shortDescription" class="form-group__error">{{ errors.shortDescription }}</p>
            </div>
            </div>
          </div>

          <!-- Full Description -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Full Description <span class="required">*</span></h3>
            </div>
            <div class="admin-card__body" style="padding: 0;">
              <MarkdownEditor
                v-model="form.description"
                placeholder="Write the full project description in Markdown..."
              />
            </div>
            <p v-if="errors.description" class="form-group__error" style="padding: 0 1.5rem 1rem;">
              {{ errors.description }}
            </p>
          </div>

          <!-- Links -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Channel & Links</h3>
            </div>
            <div class="admin-card__body">
              <div class="form-group">
                <label class="form-group__label" for="editor-channel">Public Channel</label>
                <select id="editor-channel" v-model="form.channel" class="form-select">
                  <option :value="null">Archive only</option>
                  <option v-for="channel in projectChannels" :key="channel.value" :value="channel.value">
                    {{ channel.label }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-platform">Primary Platform</label>
                <select id="editor-platform" v-model="form.platform" class="form-select">
                  <option :value="null">Not set</option>
                  <option v-for="platform in projectPlatforms" :key="platform.value" :value="platform.value">
                    {{ platform.label }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-license">License</label>
                <select id="editor-license" v-model="form.license" class="form-select">
                  <option :value="null">Not set</option>
                  <option v-for="license in projectLicenses" :key="license.value" :value="license.value">
                    {{ license.label }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-externalUrl">
                  <Icon name="lucide:external-link" />
                  Primary URL
                </label>
                <input
                  id="editor-externalUrl"
                  v-model="form.externalUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.externalUrl }"
                  placeholder="https://soundcloud.com/... or https://itch.io/..."
                >
                <p v-if="errors.externalUrl" class="form-group__error">{{ errors.externalUrl }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-embedUrl">
                  <Icon name="lucide:code-2" />
                  Embed URL
                </label>
                <input
                  id="editor-embedUrl"
                  v-model="form.embedUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.embedUrl }"
                  placeholder="https://w.soundcloud.com/player/... or video embed URL"
                >
                <p v-if="errors.embedUrl" class="form-group__error">{{ errors.embedUrl }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-archiveUrl">
                  <Icon name="lucide:archive" />
                  Archive Mirror URL
                </label>
                <input
                  id="editor-archiveUrl"
                  v-model="form.archiveUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.archiveUrl }"
                  placeholder="https://archive.org/details/..."
                >
                <p v-if="errors.archiveUrl" class="form-group__error">{{ errors.archiveUrl }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-githubUrl">
                  <Icon name="simple-icons:github" />
                  GitHub URL
                </label>
                <input
                  id="editor-githubUrl"
                  v-model="form.githubUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.githubUrl }"
                  placeholder="https://github.com/username/repo"
                >
                <p v-if="errors.githubUrl" class="form-group__error">{{ errors.githubUrl }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-itchioUrl">
                  <Icon name="simple-icons:itchdotio" />
                  itch.io URL
                </label>
                <input
                  id="editor-itchioUrl"
                  v-model="form.itchioUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.itchioUrl }"
                  placeholder="https://username.itch.io/game"
                >
                <p v-if="errors.itchioUrl" class="form-group__error">{{ errors.itchioUrl }}</p>
              </div>

              <div class="form-group">
                <label class="form-group__label" for="editor-steamUrl">
                  <Icon name="simple-icons:steam" />
                  Steam URL
                </label>
                <input
                  id="editor-steamUrl"
                  v-model="form.steamUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.steamUrl }"
                  placeholder="https://store.steampowered.com/app/..."
                >
                <p v-if="errors.steamUrl" class="form-group__error">{{ errors.steamUrl }}</p>
              </div>

              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-group__label" for="editor-youtubeUrl">
                  <Icon name="simple-icons:youtube" />
                  YouTube URL
                </label>
                <input
                  id="editor-youtubeUrl"
                  v-model="form.youtubeUrl"
                  type="url"
                  class="form-input"
                  :class="{ 'form-input--error': errors.youtubeUrl }"
                  placeholder="https://youtube.com/watch?v=..."
                >
                <p v-if="errors.youtubeUrl" class="form-group__error">{{ errors.youtubeUrl }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Sidebar -->
        <div class="article-editor__sidebar">
          <!-- Type -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Project Type</h3>
            </div>
            <div class="admin-card__body">
              <select v-model="form.type" class="form-select">
                <option v-for="t in projectTypes" :key="t.value" :value="t.value">
                  {{ t.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- Status & Featured -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Status</h3>
            </div>
            <div class="admin-card__body">
              <select v-model="form.status" class="form-select">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>

              <label class="checkbox-label" style="margin-top: 1rem;">
                <input v-model="form.featured" type="checkbox" class="checkbox">
                <span>Featured Project</span>
              </label>
            </div>
          </div>

          <!-- Cover Image -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Cover Image</h3>
            </div>
            <div class="admin-card__body">
              <ImageUpload v-model="form.coverImageUrl" />
            </div>
          </div>

          <!-- Gallery -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Gallery</h3>
            </div>
            <div class="admin-card__body">
              <GalleryUpload v-model="form.galleryUrls" />
            </div>
          </div>

          <!-- Tags -->
          <div class="admin-card">
            <div class="admin-card__header">
              <h3>Tags</h3>
            </div>
            <div class="admin-card__body">
              <TagSelector v-model="form.tags" />
            </div>
          </div>
        </div>
      </fieldset>

      <!-- Delete Confirmation Modal -->
      <Teleport to="body">
        <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="showDeleteConfirm = false">
          <div class="modal">
            <div class="modal__header">
              <h2>Delete Project</h2>
              <button class="btn btn--ghost btn--icon" @click="showDeleteConfirm = false">
                <Icon name="lucide:x" />
              </button>
            </div>
            <div class="modal__body">
              <p>Are you sure you want to delete <strong>"{{ form.title }}"</strong>?</p>
              <p style="color: #94a3b8; font-size: 0.875rem;">This action cannot be undone.</p>
            </div>
            <div class="modal__footer">
              <button class="btn btn--secondary" @click="showDeleteConfirm = false">Cancel</button>
              <button
                class="btn btn--danger"
                :disabled="isDeleting"
                @click="deleteProject"
              >
                <Icon v-if="isDeleting" name="lucide:loader-2" style="animation: spin 1s linear infinite;" />
                {{ isDeleting ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.9375rem;
  color: var(--admin-text);
}

.checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

.required {
  color: #ef4444;
  font-weight: 500;
}
</style>
