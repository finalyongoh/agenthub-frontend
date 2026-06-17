<script setup>
import { ArrowLeft, Send } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { discussionApi, isAuthenticated } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const error = ref('')
const repositoryId = computed(() => route.params.id)
const form = reactive({
  title: '',
  body: '',
})

async function submit() {
  if (!isAuthenticated.value) {
    error.value = '로그인 후 레포 discussion을 작성할 수 있습니다.'
    return
  }

  error.value = ''
  try {
    await discussionApi.create(repositoryId.value, form)
    router.push(`/repositories/${repositoryId.value}/discussions`)
  } catch (err) {
    error.value = err.message || 'Discussion 작성에 실패했습니다.'
  }
}
</script>

<template>
  <PublicLayout>
    <main class="page-shell write-shell">
      <RouterLink class="back-link" :to="`/repositories/${repositoryId}/discussions`">
        <ArrowLeft :size="18" />
        Back to discussions
      </RouterLink>

      <form class="community-composer write-panel" @submit.prevent="submit">
        <div class="section-title composer-title">
          <h2>New repository discussion</h2>
        </div>
        <input v-model="form.title" type="text" placeholder="Discussion title" />
        <textarea v-model="form.body" placeholder="Ask or share something about this repository..." />
        <p v-if="error" class="form-error">{{ error }}</p>
        <button class="mini-button accent wide" type="submit">
          <Send :size="16" />
          Publish
        </button>
      </form>
    </main>
  </PublicLayout>
</template>
