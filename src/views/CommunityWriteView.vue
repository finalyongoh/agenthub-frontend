<script setup>
import { ArrowLeft, ImagePlus, Send, X } from '@lucide/vue'
import { onBeforeUnmount, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, isAuthenticated } from '@/lib/api'

const router = useRouter()
const error = ref('')
const image = ref(null)
const imagePreview = ref('')
const form = reactive({
  title: '',
  body: '',
})

async function submit() {
  if (!isAuthenticated.value) {
    error.value = '게시글 작성은 로그인 후 사용할 수 있습니다.'
    return
  }

  error.value = ''
  try {
    const payload = new FormData()
    payload.append('title', form.title.trim())
    payload.append('body', form.body.trim())
    if (image.value) payload.append('image', image.value)
    await communityApi.createPost(payload)
    router.push('/community')
  } catch (err) {
    error.value = err.message || '게시글 작성에 실패했습니다.'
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

      <form v-else class="community-composer write-panel" @submit.prevent="submit">
        <div class="section-title composer-title">
          <h2>Write a post</h2>
        </div>
        <input v-model="form.title" type="text" placeholder="Post title" />
        <textarea v-model="form.body" placeholder="Write anything for the community board..." />
        <div class="post-image-uploader">
          <label class="post-image-select">
            <ImagePlus :size="18" />
            <span>{{ image ? image.name : 'Add image' }}</span>
            <input type="file" accept=".jpg,.jpeg,image/jpeg,image/jpg,image/png,image/gif,image/webp" @change="selectImage" />
          </label>
          <span class="muted-copy">JPG, JPEG, PNG, GIF or WebP · max 10MB</span>
        </div>
        <div v-if="imagePreview" class="post-image-preview">
          <img :src="imagePreview" alt="Selected post image preview" />
          <button type="button" aria-label="Remove selected image" @click="clearImage">
            <X :size="18" />
          </button>
        </div>
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="mini-button accent wide" type="submit">
          <Send :size="16" />
          Post
        </button>
      </form>
    </main>
  </PublicLayout>
</template>
