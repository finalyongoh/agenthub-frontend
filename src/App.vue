<script setup>
import { computed, onMounted, reactive, ref } from 'vue'

const token = ref(localStorage.getItem('agenthubToken') || '')
const loading = ref('')
const response = ref(null)
const error = ref(null)
const currentUser = ref(null)

const signupForm = reactive({
  email: `tester${Date.now()}@agenthub.local`,
  password: 'password123',
  nickname: '테스터',
})

const loginForm = reactive({
  email: signupForm.email,
  password: signupForm.password,
})

const postForm = reactive({
  title: '자유게시판 테스트 글',
  body: '프론트에서 작성한 자유게시판 테스트 본문입니다.',
})

const discussionForm = reactive({
  repositoryId: '',
  title: '레포 토론 테스트 글',
  body: '프론트에서 작성한 레포별 토론 테스트 본문입니다.',
})

const posts = ref([])
const discussions = ref([])
const syncLogs = ref([])
const repositories = ref([])
const bookmarks = ref([])
const notifications = ref([])
const bookmarkPage = reactive({
  page: 1,
  limit: 20,
  total: 0,
})
const notificationPage = reactive({
  page: 1,
  limit: 20,
  total: 0,
  read: null,
})
const unreadCount = ref(0)
const hasToken = computed(() => token.value.length > 0)
const currentUserId = computed(() => currentUser.value?.id || '')
const selectedRepository = computed(
  () => repositories.value.find((repository) => repository.id === discussionForm.repositoryId) || null,
)
const bookmarkedRepositoryIds = computed(() =>
  new Set(bookmarks.value.map((bookmark) => bookmark.repository.id)),
)

const syncForm = reactive({
  limit: 10,
  force: false,
})

function setToken(nextToken) {
  token.value = nextToken || ''
  if (token.value) {
    localStorage.setItem('agenthubToken', token.value)
  } else {
    localStorage.removeItem('agenthubToken')
    currentUser.value = null
  }
}

function syncLoginFromSignup() {
  loginForm.email = signupForm.email
  loginForm.password = signupForm.password
}

async function request(path, options = {}) {
  loading.value = `${options.method || 'GET'} ${path}`
  error.value = null
  response.value = null

  try {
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
      throw {
        status: res.status,
        data,
      }
    }

    response.value = {
      status: res.status,
      data,
    }

    return data
  } catch (err) {
    error.value = err
    return null
  } finally {
    loading.value = ''
  }
}

function safeParseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function signup() {
  const data = await request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(signupForm),
  })

  if (data?.accessToken) {
    setToken(data.accessToken)
    currentUser.value = data.user
    syncLoginFromSignup()
  }
}

async function login() {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(loginForm),
  })

  if (data?.accessToken) {
    setToken(data.accessToken)
    currentUser.value = data.user
    await loadBookmarks()
    await loadUnreadCount()
    await loadUnreadNotifications()
  }
}

async function loadMe() {
  const data = await request('/api/auth/me')
  if (data) {
    currentUser.value = data
  }
}

async function logout() {
  await request('/api/auth/logout', {
    method: 'POST',
  })
  setToken('')
}

function canDelete(item) {
  return currentUserId.value && item.userId === currentUserId.value
}

async function createPost() {
  const data = await request('/api/posts', {
    method: 'POST',
    body: JSON.stringify(postForm),
  })

  if (data) {
    await loadPosts()
  }
}

async function loadPosts() {
  const data = await request('/api/posts')
  posts.value = Array.isArray(data) ? data : []
}

async function deletePost(postId) {
  const data = await request(`/api/posts/${postId}`, {
    method: 'DELETE',
  })

  if (data) {
    await loadPosts()
  }
}

async function createDiscussion() {
  if (!discussionForm.repositoryId) {
    error.value = {
      status: 400,
      data: '수집된 Agent 레포를 먼저 선택하세요.',
    }
    return
  }

  const data = await request(`/api/repositories/${discussionForm.repositoryId}/discussions`, {
    method: 'POST',
    body: JSON.stringify({
      title: discussionForm.title,
      body: discussionForm.body,
    }),
  })

  if (data) {
    await loadDiscussions()
  }
}

async function loadDiscussions() {
  if (!discussionForm.repositoryId) {
    discussions.value = []
    return
  }

  const data = await request(`/api/repositories/${discussionForm.repositoryId}/discussions`)
  discussions.value = Array.isArray(data) ? data : []
}

async function deleteDiscussion(discussionId) {
  const data = await request(
    `/api/repositories/${discussionForm.repositoryId}/discussions/${discussionId}`,
    {
      method: 'DELETE',
    },
  )

  if (data) {
    await loadDiscussions()
  }
}

async function runGithubSync() {
  const data = await request('/api/admin/github/sync-agent-repositories', {
    method: 'POST',
    body: JSON.stringify({
      limit: Number(syncForm.limit),
      force: syncForm.force,
    }),
  })

  if (data) {
    await loadSyncLogs()
    await loadRepositories()
  }
}

async function loadSyncLogs() {
  const data = await request('/api/admin/github/sync-logs?limit=10')
  syncLogs.value = Array.isArray(data?.items) ? data.items : []
}

async function loadRepositories() {
  const data = await request('/api/repositories?limit=10&sort=fetched')
  repositories.value = Array.isArray(data?.items) ? data.items : []
  if (!discussionForm.repositoryId && repositories.value.length > 0) {
    discussionForm.repositoryId = repositories.value[0].id
    await loadDiscussions()
  }
}

async function createBookmark(repositoryId) {
  const data = await request(`/api/repositories/${repositoryId}/bookmark`, {
    method: 'POST',
  })

  if (data) {
    bookmarkPage.page = 1
    await loadBookmarks()
  }
}

async function deleteBookmark(repositoryId) {
  await request(`/api/repositories/${repositoryId}/bookmark`, {
    method: 'DELETE',
  })

  await loadBookmarks()
}

async function loadBookmarks() {
  const data = await request(`/api/bookmarks?page=${bookmarkPage.page}&limit=${bookmarkPage.limit}`)
  bookmarks.value = Array.isArray(data?.items) ? data.items : []
  bookmarkPage.total = data?.total || 0
}

async function loadNotifications() {
  notificationPage.read = null
  const data = await request(`/api/notifications?page=${notificationPage.page}&limit=${notificationPage.limit}`)
  notifications.value = Array.isArray(data?.items) ? data.items : []
  notificationPage.total = data?.total || 0
}

async function loadUnreadNotifications() {
  notificationPage.read = false
  const data = await request(`/api/notifications?read=false&page=${notificationPage.page}&limit=${notificationPage.limit}`)
  notifications.value = Array.isArray(data?.items) ? data.items : []
  notificationPage.total = data?.total || 0
  await loadUnreadCount()
}

async function loadUnreadCount() {
  const data = await request('/api/notifications/unread-count')
  unreadCount.value = data?.count || 0
}

async function markNotificationAsRead(notificationId) {
  const data = await request(`/api/notifications/${notificationId}/read`, {
    method: 'POST',
  })

  if (data) {
    await loadUnreadCount()
    await loadNotifications()
  }
}

async function markAllNotificationsAsRead() {
  await request('/api/notifications/read-all', {
    method: 'POST',
  })
  notificationPage.page = 1
  await loadUnreadCount()
  await loadNotifications()
}

async function moveBookmarkPage(delta) {
  const nextPage = bookmarkPage.page + delta
  if (nextPage < 1 || (nextPage - 1) * bookmarkPage.limit >= bookmarkPage.total) {
    return
  }
  bookmarkPage.page = nextPage
  await loadBookmarks()
}

async function moveNotificationPage(delta) {
  const nextPage = notificationPage.page + delta
  if (nextPage < 1 || (nextPage - 1) * notificationPage.limit >= notificationPage.total) {
    return
  }
  notificationPage.page = nextPage
  if (notificationPage.read === false) {
    await loadUnreadNotifications()
  } else {
    await loadNotifications()
  }
}

async function requestAnalysis(repositoryId) {
  const data = await request(`/api/repositories/${repositoryId}/analysis`, {
    method: 'POST',
  })

  if (data) {
    await loadRepositories()
  }
}

async function selectRepository(repositoryId) {
  discussionForm.repositoryId = repositoryId
  discussions.value = []
  await loadDiscussions()
}

function clearResult() {
  response.value = null
  error.value = null
}

onMounted(() => {
  if (hasToken.value) {
    loadMe()
    loadBookmarks()
    loadUnreadCount()
    loadUnreadNotifications()
  }
})
</script>

<template>
  <main class="shell">
    <section class="toolbar">
      <div>
        <p class="eyebrow">AgentHub API Tester</p>
        <h1>게시판 API 테스트</h1>
      </div>
      <div class="token-state" :class="{ active: hasToken }">
        {{ hasToken ? 'JWT 저장됨' : 'JWT 없음' }}
      </div>
    </section>

    <section class="grid">
      <form class="panel" @submit.prevent="signup">
        <div class="panel-head">
          <h2>회원가입</h2>
          <button type="button" class="ghost" @click="syncLoginFromSignup">복사</button>
        </div>

        <label>
          이메일
          <input v-model="signupForm.email" type="email" autocomplete="email" required />
        </label>

        <label>
          비밀번호
          <input v-model="signupForm.password" type="password" autocomplete="new-password" required />
        </label>

        <label>
          닉네임
          <input v-model="signupForm.nickname" type="text" required />
        </label>

        <button type="submit" :disabled="loading === 'POST /api/auth/signup'">
          {{ loading === 'POST /api/auth/signup' ? '요청 중...' : '회원가입' }}
        </button>
      </form>

      <form class="panel" @submit.prevent="login">
        <div class="panel-head">
          <h2>로그인</h2>
        </div>

        <label>
          이메일
          <input v-model="loginForm.email" type="email" autocomplete="email" required />
        </label>

        <label>
          비밀번호
          <input v-model="loginForm.password" type="password" autocomplete="current-password" required />
        </label>

        <button type="submit" :disabled="loading === 'POST /api/auth/login'">
          {{ loading === 'POST /api/auth/login' ? '요청 중...' : '로그인' }}
        </button>
      </form>
    </section>

    <section class="panel actions">
      <div>
        <h2>인증 확인</h2>
        <p>
          {{
            currentUser
              ? `${currentUser.nickname} (${currentUser.email})`
              : '게시글 작성은 저장된 JWT를 Authorization 헤더에 담아 요청합니다.'
          }}
        </p>
      </div>
      <div class="button-row">
        <button type="button" :disabled="!hasToken" @click="loadMe">내 정보</button>
        <button type="button" :disabled="!hasToken" @click="loadBookmarks">북마크</button>
        <button type="button" :disabled="!hasToken" @click="loadNotifications">
          알림 {{ unreadCount }}
        </button>
        <button type="button" class="secondary" :disabled="!hasToken" @click="logout">로그아웃</button>
        <button type="button" class="ghost" :disabled="!hasToken" @click="setToken('')">토큰 삭제</button>
      </div>
    </section>

    <section class="grid">
      <form class="panel" @submit.prevent="createPost">
        <div class="panel-head">
          <h2>자유게시판 posts</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadPosts">목록 조회</button>
        </div>

        <label>
          제목
          <input v-model="postForm.title" type="text" required />
        </label>

        <label>
          본문
          <textarea v-model="postForm.body" required />
        </label>

        <button type="submit" :disabled="!hasToken || loading === 'POST /api/posts'">작성</button>

        <div class="list">
          <article v-for="post in posts" :key="post.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ post.title }}</strong>
              <button
                v-if="canDelete(post)"
                type="button"
                class="danger"
                :disabled="!hasToken || loading === `DELETE /api/posts/${post.id}`"
                @click="deletePost(post.id)"
              >
                삭제
              </button>
            </div>
            <p>{{ post.body }}</p>
            <small>{{ post.status }} · {{ post.createdAt }}</small>
          </article>
          <p v-if="posts.length === 0" class="empty-list">조회된 자유게시글이 없습니다.</p>
        </div>
      </form>

      <form class="panel" @submit.prevent="createDiscussion">
        <div class="panel-head">
          <h2>레포 토론 repository_discussions</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadDiscussions">목록 조회</button>
        </div>

        <label>
          수집된 레포지토리
          <div class="input-row">
            <select v-model="discussionForm.repositoryId" required @change="loadDiscussions">
              <option value="" disabled>수집된 레포를 선택하세요</option>
              <option v-for="repository in repositories" :key="repository.id" :value="repository.id">
                {{ repository.fullName }}
              </option>
            </select>
            <button type="button" class="ghost" :disabled="!hasToken" @click="loadRepositories">레포 조회</button>
          </div>
        </label>

        <p v-if="selectedRepository" class="empty-list">
          선택됨: {{ selectedRepository.fullName }} · score {{ selectedRepository.agentScore }}
        </p>

        <label>
          제목
          <input v-model="discussionForm.title" type="text" required />
        </label>

        <label>
          본문
          <textarea v-model="discussionForm.body" required />
        </label>

        <button type="submit" :disabled="!hasToken || !discussionForm.repositoryId || loading.includes('/discussions')">작성</button>

        <div class="list">
          <article v-for="discussion in discussions" :key="discussion.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ discussion.title }}</strong>
              <button
                v-if="canDelete(discussion)"
                type="button"
                class="danger"
                :disabled="!hasToken || loading.includes(`/discussions/${discussion.id}`)"
                @click="deleteDiscussion(discussion.id)"
              >
                삭제
              </button>
            </div>
            <p>{{ discussion.body }}</p>
            <small>{{ discussion.status }} · {{ discussion.createdAt }}</small>
          </article>
          <p v-if="discussions.length === 0" class="empty-list">조회된 레포 토론이 없습니다.</p>
        </div>
      </form>
    </section>

    <section class="grid">
      <form class="panel" @submit.prevent="runGithubSync">
        <div class="panel-head">
          <h2>GitHub Batch 실행</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadSyncLogs">로그 조회</button>
        </div>
        <p class="empty-list">관리자 권한 JWT가 있어야 수동 실행과 로그 조회가 성공합니다.</p>

        <label>
          수집 개수 limit
          <input v-model="syncForm.limit" type="number" min="1" max="100" required />
        </label>

        <label class="check-row">
          <input v-model="syncForm.force" type="checkbox" />
          README 강제 재수집
        </label>

        <button
          type="submit"
          :disabled="!hasToken || loading === 'POST /api/admin/github/sync-agent-repositories'"
        >
          {{
            loading === 'POST /api/admin/github/sync-agent-repositories'
              ? 'Batch 실행 중...'
              : 'githubReadmeSyncJob 실행'
          }}
        </button>

        <div class="list">
          <article v-for="log in syncLogs" :key="log.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ log.jobName }}</strong>
              <span class="badge" :class="log.status">{{ log.status }}</span>
            </div>
            <p>
              searched {{ log.searchedCount }} · saved {{ log.savedCount }} · readmes
              {{ log.readmeFetchedCount }} · related {{ log.agentRelatedCount }}
            </p>
            <small>{{ log.startedAt }} → {{ log.endedAt || 'running' }}</small>
          </article>
          <p v-if="syncLogs.length === 0" class="empty-list">조회된 Batch 실행 로그가 없습니다.</p>
        </div>
      </form>

      <section class="panel">
        <div class="panel-head">
          <h2>수집된 Agent 레포</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadRepositories">목록 조회</button>
        </div>

        <div class="list">
          <article v-for="repository in repositories" :key="repository.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ repository.fullName }}</strong>
              <span class="badge">{{ repository.agentCategory || 'unknown' }}</span>
            </div>
            <p>{{ repository.readmeSummary || repository.description || '요약 없음' }}</p>
            <small>
              {{ repository.language || 'unknown' }} · stars {{ repository.stars }} · score
              {{ repository.agentScore }}
            </small>
            <div class="button-row">
              <a :href="repository.htmlUrl" target="_blank" rel="noreferrer">GitHub</a>
              <button
                v-if="bookmarkedRepositoryIds.has(repository.id)"
                type="button"
                class="secondary"
                :disabled="!hasToken"
                @click="deleteBookmark(repository.id)"
              >
                북마크 해제
              </button>
              <button v-else type="button" :disabled="!hasToken" @click="createBookmark(repository.id)">
                북마크
              </button>
              <button type="button" :disabled="!hasToken" @click="requestAnalysis(repository.id)">
                분석 요청
              </button>
              <button type="button" :disabled="!hasToken" @click="selectRepository(repository.id)">
                토론 선택
              </button>
            </div>
          </article>
          <p v-if="repositories.length === 0" class="empty-list">조회된 Agent 레포가 없습니다.</p>
        </div>
      </section>
    </section>

    <section class="grid">
      <section class="panel">
        <div class="panel-head">
          <h2>내 북마크</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadBookmarks">목록 조회</button>
        </div>
        <p class="empty-list">총 {{ bookmarkPage.total }}개 · {{ bookmarkPage.page }} 페이지</p>

        <div class="list">
          <article v-for="bookmark in bookmarks" :key="bookmark.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ bookmark.repository.fullName }}</strong>
              <span class="badge">{{ bookmark.repository.agentCategory || 'unknown' }}</span>
            </div>
            <p>{{ bookmark.repository.readmeSummary || bookmark.repository.description || '요약 없음' }}</p>
            <small>북마크 {{ bookmark.createdAt }}</small>
            <div class="button-row">
              <button type="button" :disabled="!hasToken" @click="selectRepository(bookmark.repository.id)">
                토론 선택
              </button>
              <button type="button" class="secondary" :disabled="!hasToken" @click="deleteBookmark(bookmark.repository.id)">
                해제
              </button>
            </div>
          </article>
          <p v-if="bookmarks.length === 0" class="empty-list">북마크한 레포가 없습니다.</p>
        </div>
        <div class="button-row">
          <button type="button" class="ghost" :disabled="bookmarkPage.page <= 1" @click="moveBookmarkPage(-1)">
            이전
          </button>
          <button
            type="button"
            class="ghost"
            :disabled="bookmarkPage.page * bookmarkPage.limit >= bookmarkPage.total"
            @click="moveBookmarkPage(1)"
          >
            다음
          </button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>변경 알림</h2>
          <button type="button" class="ghost" :disabled="!hasToken" @click="loadUnreadNotifications">
            미확인만
          </button>
        </div>
        <p class="empty-list">미확인 {{ unreadCount }}개 · 조회 결과 {{ notificationPage.total }}개</p>

        <div class="button-row">
          <button type="button" :disabled="!hasToken" @click="loadNotifications">전체 알림 조회</button>
          <button type="button" class="secondary" :disabled="!hasToken || unreadCount === 0" @click="markAllNotificationsAsRead">
            전체 읽음
          </button>
        </div>

        <div class="list">
          <article v-for="notification in notifications" :key="notification.id" class="list-item">
            <div class="list-item-head">
              <strong>{{ notification.repositoryFullName }}</strong>
              <span class="badge" :class="{ completed: notification.read }">
                {{ notification.read ? '확인' : '미확인' }}
              </span>
            </div>
            <p>{{ notification.message }}</p>
            <small>
              {{ notification.type }} · {{ notification.oldSha || '-' }} → {{ notification.newSha || '-' }} ·
              {{ notification.createdAt }}
            </small>
            <div class="button-row">
              <button
                type="button"
                :disabled="!hasToken || notification.read"
                @click="markNotificationAsRead(notification.id)"
              >
                확인 처리
              </button>
              <button type="button" class="ghost" :disabled="!hasToken" @click="selectRepository(notification.repositoryId)">
                토론 선택
              </button>
            </div>
          </article>
          <p v-if="notifications.length === 0" class="empty-list">조회된 알림이 없습니다.</p>
        </div>
        <div class="button-row">
          <button type="button" class="ghost" :disabled="notificationPage.page <= 1" @click="moveNotificationPage(-1)">
            이전
          </button>
          <button
            type="button"
            class="ghost"
            :disabled="notificationPage.page * notificationPage.limit >= notificationPage.total"
            @click="moveNotificationPage(1)"
          >
            다음
          </button>
        </div>
      </section>
    </section>

    <section class="panel result">
      <div class="panel-head">
        <h2>응답</h2>
        <button type="button" class="ghost" @click="clearResult">
          비우기
        </button>
      </div>

      <pre v-if="error">{{ JSON.stringify(error, null, 2) }}</pre>
      <pre v-else-if="response">{{ JSON.stringify(response, null, 2) }}</pre>
      <p v-else class="empty">아직 요청 결과가 없습니다.</p>
    </section>
  </main>
</template>
