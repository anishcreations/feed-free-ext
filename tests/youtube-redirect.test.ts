// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState } from '../src/config/defaults'
import { resetRedirectGuard } from '../src/content/shared/utils'
import {
  handleYouTubeRedirect,
  setupYouTubeLogoInterceptor,
  updateYouTubeLogoLink,
} from '../src/content/youtube/redirect'

describe('YouTube Redirect', () => {
  const originalLocation = window.location
  let disposeInterceptor: (() => void) | null = null

  beforeEach(() => {
    resetRedirectGuard()
    delete (window as any).location
    window.location = {
      ...originalLocation,
      pathname: '/',
      href: 'https://www.youtube.com/',
      replace: vi.fn(),
      assign: vi.fn(),
    } as any
    document.body.innerHTML = ''
  })

  afterEach(() => {
    disposeInterceptor?.()
    disposeInterceptor = null
    resetRedirectGuard()
    window.location = originalLocation
    vi.restoreAllMocks()
  })

  it('redirects home to /feed/subscriptions when redirectHomeToSubscriptions is enabled', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true

    const didRedirect = handleYouTubeRedirect(state)
    expect(didRedirect).toBe(true)
    expect(window.location.replace).toHaveBeenCalledWith('/feed/subscriptions')
  })

  it('does not redirect when redirectHomeToSubscriptions is disabled', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = false

    const didRedirect = handleYouTubeRedirect(state)
    expect(didRedirect).toBe(false)
    expect(window.location.replace).not.toHaveBeenCalled()
  })

  it('does not redirect when master switch is disabled', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true
    state.globalEnabled = false

    const didRedirect = handleYouTubeRedirect(state)
    expect(didRedirect).toBe(false)
    expect(window.location.replace).not.toHaveBeenCalled()
  })

  it('does not redirect when on a non-home path', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true
    window.location.pathname = '/watch'

    const didRedirect = handleYouTubeRedirect(state)
    expect(didRedirect).toBe(false)
    expect(window.location.replace).not.toHaveBeenCalled()
  })

  it('updates the logo link href to /feed/subscriptions when redirect is active', () => {
    const state = createDefaultState()
    document.body.innerHTML = '<a id="logo" href="/">YouTube</a>'

    state.youtube.redirectHomeToSubscriptions = true
    updateYouTubeLogoLink(state)
    expect((document.getElementById('logo') as HTMLAnchorElement).getAttribute('href')).toBe('/feed/subscriptions')

    state.youtube.redirectHomeToSubscriptions = false
    updateYouTubeLogoLink(state)
    expect((document.getElementById('logo') as HTMLAnchorElement).getAttribute('href')).toBe('/')
  })

  it('intercepts plain left-clicks on YouTube logo, preserves Ctrl/Cmd/Shift clicks, and cleans up on dispose', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true
    document.body.innerHTML = '<a id="logo" href="/"><span>YouTube</span></a>'
    const logoSpan = document.querySelector('#logo span') as HTMLElement

    disposeInterceptor = setupYouTubeLogoInterceptor(() => state)

    // Plain left click intercepts and redirects via location.assign
    logoSpan.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    expect(window.location.assign).toHaveBeenCalledWith('/feed/subscriptions')

    // Ctrl+click is NOT intercepted (lets browser open a new tab)
    ;(window.location.assign as ReturnType<typeof vi.fn>).mockClear()
    logoSpan.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }))
    expect(window.location.assign).not.toHaveBeenCalled()

    // Meta+click is NOT intercepted
    logoSpan.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true }))
    expect(window.location.assign).not.toHaveBeenCalled()

    // After disposal, clicks are no longer intercepted
    disposeInterceptor()
    disposeInterceptor = null
    logoSpan.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    expect(window.location.assign).not.toHaveBeenCalled()
  })

  it('prevents infinite redirect loops via redirect guard', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true

    expect(handleYouTubeRedirect(state)).toBe(true)
    expect(handleYouTubeRedirect(state)).toBe(true)
    expect(handleYouTubeRedirect(state)).toBe(true)
    expect(handleYouTubeRedirect(state)).toBe(false)
  })
})
