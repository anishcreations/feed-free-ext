import type { FeedFreeState, LinkedInState } from '../../types'
import { canRedirectSafely } from '../shared/utils'

const log = console.log.bind(console, '[FeedFree:LinkedIn]')
const err = console.error.bind(console, '[FeedFree:LinkedIn]')

export function isLinkedInFeedPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return clean === '/' || clean === '/feed'
}

export function getLinkedInProfilePath(): string {
  try {
    const candidates = document.querySelectorAll<HTMLAnchorElement>(
      'header a[href^="/in/"], nav a[href^="/in/"], .feed-identity-module a[href^="/in/"], aside a[href^="/in/"]',
    )
    for (const link of candidates) {
      const href = link.getAttribute('href') || ''
      const match = href.match(/^\/in\/([^/?#]+)/)
      if (match && match[1] && match[1].toLowerCase() !== 'me') {
        return `/in/${match[1]}/`
      }
    }
  } catch (e) {
    err('getLinkedInProfilePath failed:', e)
  }
  return '/in/me/'
}

export function resolveLinkedInTargetUrl(
  target: LinkedInState['homeRedirectTarget'],
): string | null {
  switch (target) {
    case 'jobs':
      return '/jobs/'
    case 'messaging':
      return '/messaging/'
    case 'profile':
      return getLinkedInProfilePath()
    case 'network':
      return '/mynetwork/'
    case 'blank':
      return null
  }
}

export function handleLinkedInRedirect(state: FeedFreeState): boolean {
  try {
    if (!state.globalEnabled || !state.linkedin.nukeHomeFeed) return false
    if (!isLinkedInFeedPath(location.pathname)) return false

    const dest = resolveLinkedInTargetUrl(state.linkedin.homeRedirectTarget || 'jobs')
    if (!dest) return false

    if (!canRedirectSafely('linkedin')) return false

    log(`nukeHomeFeed — redirecting to ${dest}`)
    location.replace(dest)
    return true
  } catch (e) {
    err('handleLinkedInRedirect failed:', e)
    return false
  }
}

let activeHomeDisposer: (() => void) | null = null

export function setupLinkedInHomeInterceptor(getState: () => FeedFreeState | null): () => void {
  if (activeHomeDisposer) return activeHomeDisposer

  const onClick = (event: MouseEvent): void => {
    const state = getState()
    if (!state || !state.globalEnabled || !state.linkedin.nukeHomeFeed) return

    const dest = resolveLinkedInTargetUrl(state.linkedin.homeRedirectTarget || 'jobs')
    if (!dest) return

    const target = event.target as HTMLElement | null
    if (!target) return

    const anchor = target.closest<HTMLAnchorElement>(
      'a.global-nav__branding, header a[href="/feed/"], header a[href="https://www.linkedin.com/feed/"], nav a[href="/feed/"], nav a[href="/"]',
    )
    if (!anchor) return

    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    location.assign(dest)
  }

  document.addEventListener('click', onClick, true)
  const dispose = (): void => {
    document.removeEventListener('click', onClick, true)
    if (activeHomeDisposer === dispose) {
      activeHomeDisposer = null
    }
  }
  activeHomeDisposer = dispose
  return dispose
}
