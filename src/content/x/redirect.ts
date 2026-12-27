import type { FeedFreeState } from '../../types'
import { canRedirectSafely } from '../shared/utils'

const log = console.log.bind(console, '[FeedFree:X]')
const err = console.error.bind(console, '[FeedFree:X]')

const NON_PROFILE_PATHS = new Set(['home', 'explore', 'notifications', 'messages', 'search', 'compose', 'settings'])

export function isXHomePath(pathname: string): boolean {
  return pathname === '/' || pathname === '' || pathname === '/home'
}

export function getXProfilePath(): string | null {
  try {
    const link =
      document.querySelector<HTMLAnchorElement>('a[data-testid="AppTabBar_Profile_Link"]') ||
      document.querySelector<HTMLAnchorElement>('nav a[aria-label="Profile"]')
    if (!link) return null
    const href = link.getAttribute('href') || ''
    const clean = href.replace(/^\/+|\/+$/g, '').split('?')[0]
    if (!clean || clean.includes('/') || clean.startsWith('i/') || NON_PROFILE_PATHS.has(clean)) {
      return null
    }
    return `/${clean}`
  } catch (e) {
    err('getXProfilePath failed:', e)
    return null
  }
}

export function getEffectiveXRedirectTarget(
  state: FeedFreeState,
): 'profile' | 'following' | 'bookmarks' | 'messages' {
  const target =
    state.x.forceFollowingTab && !state.x.nukeHomeFeed
      ? 'following'
      : state.x.homeRedirectTarget || 'profile'

  if (target === 'messages' && state.x.blockMessages) {
    return 'profile'
  }
  return target
}

export function resolveXDestination(state: FeedFreeState): string | null {
  const target = getEffectiveXRedirectTarget(state)
  if (target === 'following') return null
  if (target === 'bookmarks') return '/i/bookmarks'
  if (target === 'messages') return '/messages'
  return getXProfilePath()
}

export function handleXRedirect(state: FeedFreeState): boolean {
  try {
    if (!state.globalEnabled) return false

    const path = location.pathname

    if (state.x.blockMessages && (path === '/messages' || path.startsWith('/messages/'))) {
      const dest = getXProfilePath() || '/i/bookmarks'
      if (!canRedirectSafely('x')) return false
      log(`blockMessages — redirecting to ${dest}`)
      location.replace(dest)
      return true
    }

    if (state.x.nukeExplore && (path === '/explore' || path.startsWith('/explore/'))) {
      const dest = resolveXDestination(state) || getXProfilePath() || '/i/bookmarks'
      if (!canRedirectSafely('x')) return false
      log(`nukeExplore — redirecting to ${dest}`)
      location.replace(dest)
      return true
    }

    const redirectActive = state.x.nukeHomeFeed || state.x.forceFollowingTab
    if (!redirectActive || !isXHomePath(path)) return false

    const target = getEffectiveXRedirectTarget(state)
    if (target === 'following') return false

    const dest = resolveXDestination(state)
    if (dest && dest !== path) {
      if (!canRedirectSafely('x')) return false
      log(`nukeHomeFeed — redirecting to ${dest}`)
      location.replace(dest)
      return true
    }
  } catch (e) {
    err('handleXRedirect failed:', e)
  }
  return false
}

let lastFollowingSwitchUrl = ''

export function resetFollowingSwitchTracking(): void {
  lastFollowingSwitchUrl = ''
}

export function enforceFollowingTab(state: FeedFreeState): boolean {
  if (!state.globalEnabled) return false
  const redirectActive = state.x.nukeHomeFeed || state.x.forceFollowingTab
  if (!redirectActive || getEffectiveXRedirectTarget(state) !== 'following') return false
  if (!isXHomePath(location.pathname)) return false
  if (lastFollowingSwitchUrl === location.href) return false

  const tablists = document.querySelectorAll('[data-testid="primaryColumn"] [role="tablist"]')
  for (const tablist of tablists) {
    const tabs = Array.from(tablist.querySelectorAll<HTMLElement>('[role="tab"]'))
    if (tabs.length < 2) continue

    const forYouTab = tabs.find((t) => /for you/i.test(t.textContent || ''))
    const followingTab = tabs.find((t) => /following/i.test(t.textContent || ''))
    if (forYouTab && followingTab) {
      if (forYouTab.getAttribute('aria-selected') === 'true') {
        lastFollowingSwitchUrl = location.href
        followingTab.click()
        return true
      }
      return false
    }

    // Language-independent fallback: X's home timeline tablist always puts
    // the algorithmic feed first (tabs[0]) and chronological Following second (tabs[1]).
    if (
      tabs.length === 2 &&
      tabs[0].getAttribute('aria-selected') === 'true' &&
      tabs[1].getAttribute('aria-selected') === 'false'
    ) {
      lastFollowingSwitchUrl = location.href
      tabs[1].click()
      return true
    }
  }
  return false
}

let activeHomeDisposer: (() => void) | null = null

export function setupXHomeInterceptor(getState: () => FeedFreeState | null): () => void {
  if (activeHomeDisposer) return activeHomeDisposer

  const onClick = (event: MouseEvent): void => {
    const state = getState()
    if (!state || !state.globalEnabled) return
    const redirectActive = state.x.nukeHomeFeed || state.x.forceFollowingTab
    if (!redirectActive) return

    const targetType = getEffectiveXRedirectTarget(state)
    if (targetType === 'following') return

    const target = event.target as HTMLElement | null
    if (!target) return

    const anchor = target.closest<HTMLAnchorElement>(
      'a[href="/home"], [data-testid="AppTabBar_Home_Link"], header a[aria-label="X"]',
    )
    if (!anchor) return

    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
      return
    }

    const dest = resolveXDestination(state)
    if (!dest) return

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
