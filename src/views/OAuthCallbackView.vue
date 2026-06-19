<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { authApi, saveSession } from '@/lib/api'

const router = useRouter()
const error = ref('')

onMounted(async () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const accessToken = params.get('accessToken')

  if (!accessToken) {
    error.value = '소셜 로그인 토큰을 확인할 수 없습니다.'
    return
  }

  try {
    saveSession({ accessToken, user: null })
    const user = await authApi.me()
    saveSession({ accessToken, user })
    window.history.replaceState(null, '', '/oauth/callback')
    router.replace('/')
  } catch (err) {
    saveSession(null)
    error.value = err.message || '소셜 로그인 처리에 실패했습니다.'
  }
})
</script>

<template>
  <AuthLayout>
    <section class="auth-copy">
      <h1>Social sign in</h1>
      <p v-if="!error">계정 정보를 확인하고 있습니다.</p>
      <p v-else class="form-error">{{ error }}</p>
    </section>
  </AuthLayout>
</template>
