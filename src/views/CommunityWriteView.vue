<script setup>
import { ArrowLeft, Send } from '@lucide/vue'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { communityApi, isAuthenticated } from '@/lib/api'

const router = useRouter()
const error = ref('')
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
    await communityApi.createPost(form)
    router.push('/community')
  } catch (err) {
    error.value = err.message || '게시글 작성에 실패했습니다.'
  }
}
</script>

<template>
  <PublicLayout>
    <main class="page-shell write-shell">
      <RouterLink class="back-link" to="/community">
        <ArrowLeft :size="18" />
        Back to board
      </RouterLink>

      <form class="community-composer write-panel" @submit.prevent="submit">
        <div class="section-title composer-title">
          <h2>Write a post</h2>
        </div>
        <input v-model="form.title" type="text" placeholder="Post title" />
        <textarea v-model="form.body" placeholder="Write anything for the community board..." />
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="mini-button accent wide" type="submit">
          <Send :size="16" />
          Post
        </button>
      </form>
    </main>
  </PublicLayout>
</template>
