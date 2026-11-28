import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let api

beforeEach(async () => {
  localStorage.clear()
  vi.resetModules()
  api = await import('./api')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('stored sessions', () => {
  it.each(['null', 'undefined', ''])(
    'discards invalid token %j and its cached user',
    async (value) => {
      localStorage.setItem('agenthubToken', value)
      localStorage.setItem('agenthubUser', '{"id":7}')
      vi.resetModules()

      const session = await import('./api')

      expect(session.isAuthenticated.value).toBe(false)
      expect(session.currentUser.value).toBeNull()
      expect(localStorage.getItem('agenthubToken')).toBeNull()
      expect(localStorage.getItem('agenthubUser')).toBeNull()
    },
  )

  it('recovers from malformed cached user data without dropping a valid token', async () => {
    localStorage.setItem('agenthubToken', 'saved-token')
    localStorage.setItem('agenthubUser', '{broken')
    vi.resetModules()

    const session = await import('./api')

    expect(session.isAuthenticated.value).toBe(true)
    expect(session.currentUser.value).toBeNull()
    expect(localStorage.getItem('agenthubUser')).toBeNull()
  })

  it('persists a login and removes both memory and storage on logout', () => {
    api.saveSession({ accessToken: 'new-token', user: { id: 7, nickname: 'Test' } })
    expect(api.isAuthenticated.value).toBe(true)
    expect(JSON.parse(localStorage.getItem('agenthubUser'))).toEqual({ id: 7, nickname: 'Test' })
    expect(localStorage.getItem('agenthubToken')).toBe('new-token')

    api.clearSession()

    expect(api.isAuthenticated.value).toBe(false)
    expect(api.currentUser.value).toBeNull()
    expect(localStorage.getItem('agenthubToken')).toBeNull()
    expect(localStorage.getItem('agenthubUser')).toBeNull()
  })
})

describe('API failures', () => {
  it('clears an expired session and notifies the UI before rejecting a 401', async () => {
    api.saveSession({ accessToken: 'expired', user: { id: 7 } })
    const expired = vi.fn(() => {
      expect(api.isAuthenticated.value).toBe(false)
      expect(localStorage.getItem('agenthubToken')).toBeNull()
    })
    window.addEventListener('agenthub:auth-expired', expired, { once: true })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"code":"EXPIRED"}', { status: 401 })),
    )

    await expect(api.authApi.me()).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'EXPIRED',
    })

    expect(expired).toHaveBeenCalledOnce()
    expect(api.currentUser.value).toBeNull()
    expect(localStorage.getItem('agenthubUser')).toBeNull()
  })

  it('sends the stored bearer token and preserves the session on a server failure', async () => {
    api.saveSession({ accessToken: 'valid', user: { id: 7 } })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options) => {
        expect(url).toBe('/api/auth/me')
        expect(options.headers.Authorization).toBe('Bearer valid')
        return new Response('{"message":"Try again","code":"UNAVAILABLE"}', { status: 503 })
      }),
    )

    await expect(api.authApi.me()).rejects.toMatchObject({
      message: 'Try again',
      status: 503,
      code: 'UNAVAILABLE',
    })
    expect(api.isAuthenticated.value).toBe(true)
  })

  it('propagates network failures without losing a valid session', async () => {
    api.saveSession({ accessToken: 'valid', user: { id: 7 } })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network unavailable')))

    await expect(api.authApi.me()).rejects.toThrow('Network unavailable')
    expect(api.isAuthenticated.value).toBe(true)
  })

  it('does not set a JSON content type on uploads and accepts an empty response', async () => {
    const upload = new FormData()
    upload.append('image', new Blob(['image'], { type: 'image/png' }), 'profile.png')
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url, options) => {
        expect(url).toBe('/api/auth/me/profile-image')
        expect(options.body).toBe(upload)
        expect(options.headers['Content-Type']).toBeUndefined()
        return new Response(null, { status: 204 })
      }),
    )

    await expect(api.authApi.updateProfileImage(upload)).resolves.toBeNull()
  })
})
