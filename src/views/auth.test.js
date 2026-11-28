import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoginView from './LoginView.vue'
import OAuthCallbackView from './OAuthCallbackView.vue'
import { clearSession, isAuthenticated } from '@/lib/api'

let app
let root

async function flushPromises() {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

async function fill(selector, value) {
  const input = root.querySelector(selector)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

async function submit() {
  root.querySelector('form.auth-card').dispatchEvent(new Event('submit', { cancelable: true }))
  await nextTick()
}

beforeEach(() => {
  clearSession()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  app?.unmount()
  root?.remove()
  vi.unstubAllGlobals()
})

async function mountAuth(component, path) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div>Home</div>' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div>Other</div>' } },
    ],
  })
  await router.push(path)
  root = document.createElement('div')
  document.body.append(root)
  app = createApp(component)
  app.use(router)
  app.mount(root)
  return router
}

describe('email login', () => {
  it('shows an API rejection, stays signed out and allows another attempt', async () => {
    let rejectRequest
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            rejectRequest = resolve
          }),
      ),
    )
    const router = await mountAuth(LoginView, '/login')
    await fill('input[type="email"]', 'test@example.com')
    await fill('input[type="password"]', 'incorrect')
    await submit()
    expect(root.querySelector('button[type="submit"]').disabled).toBe(true)

    rejectRequest(new Response('{"message":"Invalid credentials"}', { status: 403 }))
    await flushPromises()

    expect(root.querySelector('.form-error').textContent).toBe('Invalid credentials')
    expect(root.querySelector('button[type="submit"]').disabled).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')
    expect(isAuthenticated.value).toBe(false)
  })

  it('persists a successful session and navigates home', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options) => {
        expect(url).toBe('/api/auth/login')
        expect(JSON.parse(options.body)).toEqual({
          email: 'test@example.com',
          password: 'password',
        })
        return new Response('{"accessToken":"login-token","user":{"id":7,"nickname":"Test"}}')
      }),
    )
    const router = await mountAuth(LoginView, '/login')
    await fill('input[type="email"]', 'test@example.com')
    await fill('input[type="password"]', 'password')
    await submit()
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
    expect(localStorage.getItem('agenthubToken')).toBe('login-token')
    expect(isAuthenticated.value).toBe(true)
  })
})

describe('OAuth callback', () => {
  it('reports a missing token without making a profile request', async () => {
    const fetchRequest = vi.fn()
    vi.stubGlobal('fetch', fetchRequest)
    await mountAuth(OAuthCallbackView, '/oauth/callback')
    await flushPromises()

    expect(root.querySelector('.form-error').textContent).toContain('토큰')
    expect(fetchRequest).not.toHaveBeenCalled()
    expect(isAuthenticated.value).toBe(false)
  })

  it('removes the token from browser history even when profile loading fails', async () => {
    window.history.replaceState(null, '', '/oauth/callback#accessToken=private-token')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        expect(window.location.hash).toBe('')
        return new Response('{"message":"Profile unavailable"}', { status: 503 })
      }),
    )
    const router = await mountAuth(OAuthCallbackView, '/oauth/callback')
    await flushPromises()

    expect(window.location.hash).toBe('')
    expect(root.querySelector('.form-error').textContent).toBe('Profile unavailable')
    expect(isAuthenticated.value).toBe(false)
    expect(localStorage.getItem('agenthubToken')).toBeNull()
    expect(router.currentRoute.value.path).toBe('/oauth/callback')
  })
})
