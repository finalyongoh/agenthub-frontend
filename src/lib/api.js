import { computed, ref } from 'vue'

const TOKEN_KEY = 'agenthubToken'
const USER_KEY = 'agenthubUser'

export const token = ref(localStorage.getItem(TOKEN_KEY) || '')
export const currentUser = ref(readStoredUser())
export const isAuthenticated = computed(() => Boolean(token.value))

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

function safeParseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export function saveSession(payload) {
  token.value = payload?.accessToken || ''
  currentUser.value = payload?.user || null

  if (token.value) {
    localStorage.setItem(TOKEN_KEY, token.value)
    localStorage.setItem(USER_KEY, JSON.stringify(currentUser.value))
  } else {
    clearSession()
  }
}

export function clearSession() {
  token.value = ''
  currentUser.value = null
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (token.value) {
    headers.Authorization = `Bearer ${token.value}`
  }

  const res = await fetch(path, {
    ...options,
    headers,
  })
  const text = await res.text()
  const data = text ? safeParseJson(text) : null

  if (!res.ok) {
    const message = data?.message || data?.error || `HTTP ${res.status}`
    throw new Error(message)
  }

  return data
}

export const authApi = {
  signup(payload) {
    return apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  login(payload) {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  me() {
    return apiRequest('/api/auth/me')
  },
  logout() {
    return apiRequest('/api/auth/logout', {
      method: 'POST',
    })
  },
}

export const repositoryApi = {
  list(params = {}) {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, value)
      }
    })

    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest(`/api/repositories${suffix}`)
  },
  detail(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}`)
  },
  analysis(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/analysis`, {
      method: 'POST',
    })
  },
  bookmark(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/bookmark`, {
      method: 'POST',
    })
  },
  removeBookmark(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/bookmark`, {
      method: 'DELETE',
    })
  },
}

export const communityApi = {
  listPosts() {
    return apiRequest('/api/posts')
  },
  createPost(payload) {
    return apiRequest('/api/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}

export const discussionApi = {
  list(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions`)
  },
  create(repositoryId, payload) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}

export const notificationApi = {
  unreadCount() {
    return apiRequest('/api/notifications/unread-count')
  },
  list(params = {}) {
    const query = new URLSearchParams(params)
    return apiRequest(`/api/notifications?${query.toString()}`)
  },
}
