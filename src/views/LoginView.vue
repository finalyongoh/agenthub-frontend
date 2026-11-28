<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import githubIcon from '@/assets/github-icon.png'
import googleIcon from '@/assets/google-icon.png'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { authApi, saveSession } from '@/lib/api'

const router = useRouter()
const error = ref('')
const loading = ref(false)
const form = reactive({
  email: '',
  password: '',
})

async function submit() {
  error.value = ''
  loading.value = true

  try {
    const data = await authApi.login(form)
    saveSession(data)
    router.push('/')
  } catch (err) {
    error.value = err.message || '로그인에 실패했습니다.'
  } finally {
    loading.value = false
  }
}

function startOAuth(provider) {
  authApi.startOAuth(provider)
}
</script>

<template>
  <AuthLayout>
    <section class="auth-copy">
      <h1>Sign in</h1>
      <p>Enter your credentials to access your workspace</p>
    </section>

    <form class="auth-card login-card" @submit.prevent="submit">
      <button class="oauth-button" type="button" @click="startOAuth('github')">
        <img class="oauth-provider-icon" :src="githubIcon" alt="" />
        Continue with GitHub
      </button>
      <button class="oauth-button" type="button" @click="startOAuth('google')">
        <img class="oauth-provider-icon" :src="googleIcon" alt="" />
        Continue with Google
      </button>

      <div class="divider"><span>OR LOGIN WITH</span></div>

      <label>
        EMAIL
        <input
          v-model="form.email"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          required
        />
      </label>
      <label>
        <span class="label-row">
          PASSWORD
          <a href="#">FORGOT?</a>
        </span>
        <input
          v-model="form.password"
          type="password"
          placeholder="••••••••"
          autocomplete="current-password"
          required
        />
      </label>

      <p v-if="error" class="form-error">{{ error }}</p>

      <button class="primary-auth-button" type="submit" :disabled="loading">
        {{ loading ? 'Signing in...' : 'Sign In' }}
      </button>
    </form>

    <p class="auth-switch">
      New to the frontier? <RouterLink to="/signup">Request access</RouterLink>
    </p>
    <div class="auth-mini-links">
      <a href="#">SYSTEM STATUS</a>
      <a href="#">PRIVACY</a>
      <span>V2.4.0</span>
    </div>
  </AuthLayout>
</template>
