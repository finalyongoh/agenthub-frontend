<script setup>
import { ArrowLeft, ImagePlus, Send, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, currentUser, isAuthenticated } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const error = ref('')
const image = ref(null)
const imagePreview = ref('')
const existingImageUrl = ref('')
const loading = ref(false)
const form = reactive({
  title: '',
  body: '',
})
const isEditMode = computed(() => Boolean(route.params.postId))
const pageTitle = computed(() => (isEditMode.value ? '게시글 수정' : 'Write a post'))
const submitLabel = computed(() => (isEditMode.value ? '수정 완료' : 'Post'))

async function submit() {
  if (!isAuthenticated.value) {
    error.value = isEditMode.value
      ? '게시글 수정은 로그인 후 사용할 수 있습니다.'
      : '게시글 작성은 로그인 후 사용할 수 있습니다.'
    return
  }

  if (!form.title.trim() || !form.body.trim()) {
    error.value = '제목과 내용을 입력해주세요.'
    return
  }

  error.value = ''
  try {
    const payload = new FormData()
    payload.append('title', form.title.trim())
    payload.append('body', form.body.trim())
    if (image.value) payload.append('image', image.value)
    const savedPost = isEditMode.value
      ? await communityApi.updatePost(route.params.postId, payload)
      : await communityApi.createPost(payload)
    router.push(isEditMode.value ? `/community/${savedPost.id}` : '/community')
  } catch (err) {
    error.value =
      err.message ||
      (isEditMode.value ? '게시글 수정에 실패했습니다.' : '게시글 작성에 실패했습니다.')
  }
}

async function loadPostForEdit() {
  if (!isEditMode.value || !isAuthenticated.value) return

  loading.value = true
  error.value = ''
  try {
    const post = await communityApi.getPost(route.params.postId)
    if (String(post.userId) !== String(currentUser.value?.id)) {
      error.value = '작성자만 게시글을 수정할 수 있습니다.'
      return
    }
    form.title = post.title || ''
    form.body = post.body || ''
    existingImageUrl.value = post.imageUrl || ''
  } catch (err) {
    error.value = err.message || '게시글을 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

function selectImage(event) {
  const file = event.target.files?.[0]
  if (!file) return
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    error.value = 'JPG, JPEG, PNG, GIF, WebP 이미지만 첨부할 수 있습니다.'
    event.target.value = ''
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    error.value = '이미지는 10MB 이하만 첨부할 수 있습니다.'
    event.target.value = ''
    return
  }
  clearImage()
  image.value = file
  imagePreview.value = URL.createObjectURL(file)
  error.value = ''
}

function clearImage() {
  if (imagePreview.value) URL.revokeObjectURL(imagePreview.value)
  image.value = null
  imagePreview.value = ''
}

onBeforeUnmount(clearImage)
onMounted(loadPostForEdit)
</script>

<template>
  <PublicLayout>
    <main class="page-shell write-shell">
      <RouterLink class="back-link" to="/community">
        <ArrowLeft :size="18" />
        Back to board
      </RouterLink>

      <section v-if="!isAuthenticated" class="login-required-state">
        <Send :size="34" />
        <h1>로그인이 필요합니다</h1>
        <p>커뮤니티에 글을 작성하려면 로그인해주세요.</p>
        <RouterLink class="mini-button accent" to="/login">로그인</RouterLink>
      </section>

      <section v-else-if="loading" class="empty-state">
        <h2>게시글을 불러오는 중입니다.</h2>
      </section>

      <form v-else class="community-composer write-panel" @submit.prevent="submit">
        <div class="section-title composer-title">
          <h2>{{ pageTitle }}</h2>
        </div>
        <input v-model="form.title" type="text" placeholder="Post title" />
        <textarea v-model="form.body" placeholder="Write anything for the community board..." />
        <div class="post-image-uploader">
          <label class="post-image-select">
            <ImagePlus :size="18" />
            <span>{{ image ? image.name : 'Add image' }}</span>
            <input
              type="file"
              accept=".jpg,.jpeg,image/jpeg,image/jpg,image/png,image/gif,image/webp"
              @change="selectImage"
            />
          </label>
          <span class="muted-copy">JPG, JPEG, PNG, GIF or WebP · max 10MB</span>
        </div>
        <div v-if="imagePreview || existingImageUrl" class="post-image-preview">
          <img :src="imagePreview || existingImageUrl" alt="Post image preview" />
          <button
            v-if="imagePreview"
            type="button"
            aria-label="Remove selected image"
            @click="clearImage"
          >
            <X :size="18" />
          </button>
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="mini-button accent wide" type="submit">
          <Send :size="16" />
          {{ submitLabel }}
        </button>
      </form>
    </main>
  </PublicLayout>
</template>
