import type { FeedFreeState } from '../../types'
import { canRedirectSafely } from '../shared/utils'

const log = console.log.bind(console, '[FeedFree:YouTube]')
const err = console.error.bind(console, '[FeedFree:YouTube]')

export function handleYouTubeRedirect(state: FeedFreeState): boolean {
  try {
    if (!state.globalEnabled || !state.youtube.redirectHomeToSubscriptions) return false

    const path = location.pathname
    const isHome = path === '/' || path === ''
    if (!isHome) return false

    if (!canRedirectSafely('youtube')) return false

    log('redirectHomeToSubscriptions — redirecting to /feed/subscriptions')
    location.replace('/feed/subscriptions')
    return true
  } catch (e) {
    err('handleYouTubeRedirect failed:', e)
    return false
  }
}

let activeLogoDisposer: (() => void) | null = null

export function updateYouTubeLogoLink(state: FeedFreeState): void {
  try {
    const isRedirect = state.globalEnabled && state.youtube.redirectHomeToSubscriptions
    const logos = document.querySelectorAll<HTMLAnchorElement>('a#logo, ytd-topbar-logo-renderer a, ytd-logo a')
    logos.forEach((logo) => {
      logo.href = isRedirect ? '/feed/subscriptions' : '/'
    })
  } catch (e) {
    err('updateYouTubeLogoLink failed:', e)
  }
}

export function setupYouTubeLogoInterceptor(getState: () => FeedFreeState | null): () => void {
  if (activeLogoDisposer) return activeLogoDisposer

  const onClick = (event: MouseEvent): void => {
    const state = getState()
    if (!state || !state.globalEnabled || !state.youtube.redirectHomeToSubscriptions) return

    const target = event.target as HTMLElement | null
    if (!target) return

    const logoAnchor = target.closest<HTMLAnchorElement>('a#logo, ytd-topbar-logo-renderer a, ytd-logo a, a[href="/"]')
    if (!logoAnchor) return

    const href = logoAnchor.getAttribute('href')
    if (href === '/' || href === '' || logoAnchor.id === 'logo' || logoAnchor.closest('ytd-topbar-logo-renderer')) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
        return
      }

      event.preventDefault()
      event.stopPropagation()

      const subsLink = document.querySelector<HTMLAnchorElement>(
        'ytd-guide-entry-renderer a[href="/feed/subscriptions"], ytd-mini-guide-entry-renderer a[href="/feed/subscriptions"], a[href="/feed/subscriptions"]',
      )
      if (subsLink) {
        subsLink.click()
      } else {
        location.assign('/feed/subscriptions')
      }
    }
  }

  document.addEventListener('click', onClick, true)
  const dispose = (): void => {
    document.removeEventListener('click', onClick, true)
    if (activeLogoDisposer === dispose) {
      activeLogoDisposer = null
    }
  }
  activeLogoDisposer = dispose
  return dispose
}
