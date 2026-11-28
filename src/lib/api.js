import { computed, ref } from 'vue'

const TOKEN_KEY = 'agenthubToken'
const USER_KEY = 'agenthubUser'
const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_BASE_URL || ''

const initialToken = readStoredToken()

export const token = ref(initialToken)
export const currentUser = ref(initialToken ? readStoredUser() : null)
export const isAuthenticated = computed(() => Boolean(token.value))

function readStoredToken() {
  const storedToken = localStorage.getItem(TOKEN_KEY)
  if (!storedToken || storedToken === 'null' || storedToken === 'undefined') {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    return ''
  }
  return storedToken
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    localStorage.removeItem(USER_KEY)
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

function apiUrl(path) {
  if (/^https?:\/\//.test(path)) {
    return path
  }

  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

function errorMessage(data, fallback) {
  if (typeof data === 'string') {
    const parsedData = safeParseJson(data)
    if (parsedData !== data) {
      return errorMessage(parsedData, fallback)
    }
    return data || fallback
  }

  const message = data?.message || data?.error || fallback
  if (typeof message === 'string') {
    return message
  }
  if (message == null) {
    return fallback
  }

  try {
    return JSON.stringify(message)
  } catch {
    return fallback
  }
}

export class ApiError extends Error {
  constructor(message, { status, code, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.data = data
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
  const headers = { ...options.headers }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  if (token.value) {
    headers.Authorization = `Bearer ${token.value}`
  }

  const res = await fetch(apiUrl(path), {
    ...options,
    headers,
  })
  const text = await res.text()
  const data = text ? safeParseJson(text) : null

  if (!res.ok) {
    const message =
      res.status === 401
        ? '로그인이 만료되었습니다. 다시 로그인해주세요.'
        : errorMessage(data, `HTTP ${res.status}`)

    if (res.status === 401) {
      clearSession()
      window.dispatchEvent(new CustomEvent('agenthub:auth-expired'))
    }

    throw new ApiError(message, {
      status: res.status,
      code: data?.code,
      data,
    })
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
  updateProfileImage(payload) {
    return apiRequest('/api/auth/me/profile-image', {
      method: 'POST',
      body: payload,
    })
  },
  changePassword(payload) {
    return apiRequest('/api/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  logout() {
    return apiRequest('/api/auth/logout', {
      method: 'POST',
    })
  },
  startOAuth(provider) {
    window.location.href = `${API_BASE_URL}/oauth2/authorization/${provider}`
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
  analysisStatus(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/analysis`)
  },
  bookmark(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/bookmark`, {
      method: 'POST',
    })
  },
  bookmarkStatus(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/bookmark`)
  },
  removeBookmark(repositoryId) {
    return apiRequest(`/api/repositories/${repositoryId}/bookmark`, {
      method: 'DELETE',
    })
  },
  bookmarks(params = {}) {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, value)
      }
    })

    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest(`/api/bookmarks${suffix}`)
  },
}

export const trendReportApi = {
  latest() {
    return apiRequest('/api/trend-reports/latest')
  },
  list(params = {}) {
    const query = new URLSearchParams(params)
    const suffix = query.toString() ? `?${query.toString()}` : ''
    return apiRequest(`/api/trend-reports${suffix}`)
  },
  generate() {
    return apiRequest('/api/trend-reports/generate', { method: 'POST' })
  },
}

export const communityApi = {
  listPosts() {
    return apiRequest('/api/posts')
  },
  getPost(postId) {
    return apiRequest(`/api/posts/${postId}`)
  },
  createPost(payload) {
    return apiRequest('/api/posts', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    })
  },
  updatePost(postId, payload) {
    return apiRequest(`/api/posts/${postId}`, {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    })
  },
  deletePost(postId) {
    return apiRequest(`/api/posts/${postId}`, {
      method: 'DELETE',
    })
  },
  listComments(postId) {
    return apiRequest(`/api/posts/${postId}/comments`)
  },
  createComment(postId, payload) {
    return apiRequest(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  like(postId) {
    return apiRequest(`/api/posts/${postId}/like`)
  },
  toggleLike(postId) {
    return apiRequest(`/api/posts/${postId}/like`, {
      method: 'POST',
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
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    })
  },
  listComments(repositoryId, discussionId) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions/${discussionId}/comments`)
  },
  createComment(repositoryId, discussionId, payload) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions/${discussionId}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  like(repositoryId, discussionId) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions/${discussionId}/like`)
  },
  toggleLike(repositoryId, discussionId) {
    return apiRequest(`/api/repositories/${repositoryId}/discussions/${discussionId}/like`, {
      method: 'POST',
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
  markRead(notificationId) {
    return apiRequest(`/api/notifications/${notificationId}/read`, {
      method: 'POST',
    })
  },
  markAllRead() {
    return apiRequest('/api/notifications/read-all', {
      method: 'POST',
    })
  },
}

export const reportApi = {
  create(payload) {
    return apiRequest('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
