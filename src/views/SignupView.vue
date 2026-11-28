<script setup>
import { ArrowRight, Eye } from '@lucide/vue'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import githubIcon from '@/assets/github-icon.png'
import googleIcon from '@/assets/google-icon.png'
import AuthLayout from '@/components/layout/AuthLayout.vue'
import { authApi, saveSession } from '@/lib/api'

const router = useRouter()
const error = ref('')
const loading = ref(false)
const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
})

const nickname = computed(() => `${form.firstName} ${form.lastName}`.trim())

async function submit() {
  error.value = ''
  loading.value = true

  try {
    const data = await authApi.signup({
      email: form.email,
      password: form.password,
      nickname: nickname.value || form.email.split('@')[0],
    })
    saveSession(data)
    router.push('/')
  } catch (err) {
    error.value = err.message || '계정 생성에 실패했습니다.'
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
    <form class="auth-card signup-card" @submit.prevent="submit">
      <div class="auth-title-block">
        <h1>Create account</h1>
        <p>Track AI repositories, weekly reports, and community updates in one place.</p>
      </div>

      <div class="signup-grid">
        <label>
          FIRST NAME
          <input v-model="form.firstName" type="text" placeholder="Alan" required />
        </label>
        <label>
          LAST NAME
          <input v-model="form.lastName" type="text" placeholder="Turing" required />
        </label>
      </div>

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
        PASSWORD
        <div class="password-shell">
          <input
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            minlength="8"
            autocomplete="new-password"
            required
          />
          <Eye :size="20" />
        </div>
      </label>

      <p class="password-help">Must be at least 8 characters.</p>
      <p v-if="error" class="form-error">{{ error }}</p>

      <button class="primary-auth-button signup-submit" type="submit" :disabled="loading">
        <span>{{ loading ? 'Initializing...' : 'Initialize Account' }}</span>
        <ArrowRight :size="22" />
      </button>

      <div class="divider"><span>OR CONTINUE WITH</span></div>

      <div class="oauth-grid">
        <button class="oauth-button compact" type="button" @click="startOAuth('google')">
          <img class="oauth-provider-icon" :src="googleIcon" alt="" />
          GOOGLE
        </button>
        <button class="oauth-button compact" type="button" @click="startOAuth('github')">
          <img class="oauth-provider-icon" :src="githubIcon" alt="" />
          GITHUB
        </button>
      </div>

      <p class="auth-switch inside">
        Already part of the frontier? <RouterLink to="/login">Log in</RouterLink>
      </p>
    </form>

    <p class="legal-copy">
      By initializing an account, you agree to our Terms of Intelligence and Data Protocol.
    </p>
  </AuthLayout>
</template>
