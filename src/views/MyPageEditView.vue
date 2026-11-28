<script setup>
import { ArrowLeft, Camera, LockKeyhole, Mail, ShieldCheck } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicLayout from '@/components/layout/PublicLayout.vue'
import { authApi, currentUser } from '@/lib/api'

const router = useRouter()
const loading = ref(true)
const error = ref('')
const profileMessage = ref('')
const passwordMessage = ref('')
const profileSaving = ref(false)
const passwordSaving = ref(false)
const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
})

const user = computed(() => currentUser.value || {})
const userInitial = computed(
  () => user.value.nickname?.slice(0, 1) || user.value.email?.slice(0, 1)?.toUpperCase() || 'A',
)
const loginProviderLabel = computed(() => {
  const provider = String(user.value.loginProvider || 'EMAIL').toUpperCase()
  if (provider === 'GITHUB') return 'GitHub'
  if (provider === 'GOOGLE') return 'Google'
  return 'Email'
})

function saveProfile(profile) {
  currentUser.value = profile
  localStorage.setItem('agenthubUser', JSON.stringify(profile))
}

async function loadProfile() {
  loading.value = true
  error.value = ''
  try {
    saveProfile(await authApi.me())
  } catch (requestError) {
    if (requestError.status === 401) {
      router.replace('/login')
      return
    }
    error.value = requestError.message || '프로필 정보를 불러오지 못했습니다.'
  } finally {
    loading.value = false
  }
}

async function uploadProfileImage(event) {
  const image = event.target.files?.[0]
  if (!image) return

  profileSaving.value = true
  profileMessage.value = ''
  try {
    const payload = new FormData()
    payload.append('image', image)
    saveProfile(await authApi.updateProfileImage(payload))
    profileMessage.value = '프로필 이미지가 변경되었습니다.'
  } catch (requestError) {
    profileMessage.value = requestError.message || '프로필 이미지 변경에 실패했습니다.'
  } finally {
    profileSaving.value = false
    event.target.value = ''
  }
}

async function changePassword() {
  passwordMessage.value = ''
  if (passwordForm.newPassword.length < 8) {
    passwordMessage.value = '새 비밀번호는 8자 이상이어야 합니다.'
    return
  }

  passwordSaving.value = true
  try {
    saveProfile(
      await authApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    )
    passwordForm.currentPassword = ''
    passwordForm.newPassword = ''
    passwordMessage.value = '비밀번호가 변경되었습니다.'
  } catch (requestError) {
    passwordMessage.value = requestError.message || '비밀번호 변경에 실패했습니다.'
  } finally {
    passwordSaving.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <PublicLayout>
    <main class="page-shell mypage-shell">
      <RouterLink class="back-link" to="/mypage">
        <ArrowLeft :size="18" />
        Back to my page
      </RouterLink>

      <section class="mypage-profile">
        <label
          class="mypage-avatar profile-image-picker"
          :title="profileSaving ? 'Uploading...' : 'Change profile image'"
        >
          <img
            v-if="user.profileImageUrl"
            :src="user.profileImageUrl"
            :alt="`${user.nickname || 'User'} profile`"
          />
          <span v-else>{{ userInitial }}</span>
          <span class="profile-image-overlay"><Camera :size="18" /></span>
          <input
            type="file"
            accept=".jpg,.jpeg,image/jpeg,image/jpg,image/png,image/gif,image/webp"
            :disabled="profileSaving"
            @change="uploadProfileImage"
          />
        </label>
        <div class="mypage-profile-copy">
          <span class="trend-card-label">Edit profile</span>
          <h1>{{ user.nickname || 'AgentHub user' }}</h1>
          <p><Mail :size="16" /> {{ user.email }}</p>
          <div class="mypage-badge-row">
            <span class="mypage-role"><ShieldCheck :size="15" /> {{ user.role || 'USER' }}</span>
            <span class="mypage-role provider-badge">{{ loginProviderLabel }}</span>
          </div>
          <small v-if="profileMessage" class="mypage-message">{{ profileMessage }}</small>
        </div>
      </section>

      <p v-if="loading" class="mypage-empty">Loading...</p>
      <p v-if="error" class="form-error">{{ error }}</p>

      <section class="mypage-panel">
        <div class="mypage-panel-heading">
          <div>
            <span>Security</span>
            <h2><LockKeyhole :size="20" /> Change password</h2>
          </div>
        </div>
        <form class="mypage-password-form" @submit.prevent="changePassword">
          <label>
            Current password
            <input
              v-model="passwordForm.currentPassword"
              type="password"
              autocomplete="current-password"
              required
            />
          </label>
          <label>
            New password
            <input
              v-model="passwordForm.newPassword"
              type="password"
              minlength="8"
              autocomplete="new-password"
              required
            />
          </label>
          <p v-if="passwordMessage" class="mypage-message">{{ passwordMessage }}</p>
          <button class="mini-button accent" type="submit" :disabled="passwordSaving">
            {{ passwordSaving ? 'Saving...' : 'Change password' }}
          </button>
        </form>
      </section>
    </main>
  </PublicLayout>
</template>
