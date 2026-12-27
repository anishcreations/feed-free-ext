import type { FeedFreeState } from '../../types'
import { canRedirectSafely } from '../shared/utils'

const log = console.log.bind(console, '[FeedFree:Reddit]')
const err = console.error.bind(console, '[FeedFree:Reddit]')

export function isFollowingFeedUrl(search: string): boolean {
  try {
    return new URLSearchParams(search).get('feed') === 'following'
  } catch {
    return false
  }
}

export function getRedditUsername(): string | null {
  try {
    const app = document.querySelector('shreddit-app')
    const attrName = app?.getAttribute('user-name')?.trim()
    if (attrName && attrName.toLowerCase() !== 'me') {
      return attrName
    }

    const profileLink =
      document.querySelector<HTMLAnchorElement>('#user-drawer-content a[href^="/user/"]') ||
      document.querySelector<HTMLAnchorElement>('faceplate-tracker[noun="user_profile"] a[href^="/user/"]')
    const href = profileLink?.getAttribute('href') || ''
    const match = href.match(/^\/user\/([^/?#]+)/)
    if (match && match[1] && match[1].toLowerCase() !== 'me') {
      return match[1]
    }
  } catch (e) {
    err('getRedditUsername failed:', e)
  }
  return null
}

export function getEffectiveRedditTarget(
  state: FeedFreeState,
): 'following' | 'profile' | 'saved' {
  return state.reddit.homeRedirectTarget || 'following'
}

export function resolveRedditTargetUrl(target: 'following' | 'profile' | 'saved'): string {
  if (target === 'following') return '/?feed=following'
  const username = getRedditUsername()
  if (target === 'saved') {
    return username ? `/user/${username}/saved` : '/user/me/'
  }
  return username ? `/user/${username}/` : '/user/me/'
}

export function handleRedditRedirect(state: FeedFreeState): boolean {
  try {
    if (!state.globalEnabled) return false

    const cleanPath = location.pathname.replace(/\/+$/, '') || '/'
    const redirectActive = state.reddit.nukeHomeFeed || state.reddit.redirectHomeToFollowing
    const target = getEffectiveRedditTarget(state)

    if (
      state.reddit.nukePopularAndAll &&
      (cleanPath === '/r/popular' || cleanPath === '/r/all' || cleanPath === '/explore')
    ) {
      if (!canRedirectSafely('reddit')) return false
      const dest = redirectActive ? resolveRedditTargetUrl(target) : resolveRedditTargetUrl('profile')
      log(`nukePopularAndAll — redirecting to ${dest}`)
      location.replace(dest)
      return true
    }

    if (!redirectActive || cleanPath !== '/') return false

    if (target === 'following') {
      if (!isFollowingFeedUrl(location.search)) {
        if (!canRedirectSafely('reddit')) return false
        const url = new URL(location.href)
        url.searchParams.set('feed', 'following')
        log('redirectHome — redirecting to', url.pathname + url.search)
        location.replace(url.toString())
        return true
      }
      return false
    }

    if (!canRedirectSafely('reddit')) return false
    const dest = resolveRedditTargetUrl(target)
    log(`redirectHome — redirecting to ${dest}`)
    location.replace(dest)
    return true
  } catch (e) {
    err('handleRedditRedirect failed:', e)
  }
  return false
}

let activeHomeDisposer: (() => void) | null = null

export function setupRedditHomeInterceptor(getState: () => FeedFreeState | null): () => void {
  if (activeHomeDisposer) return activeHomeDisposer

  const onClick = (event: MouseEvent): void => {
    const state = getState()
    if (!state || !state.globalEnabled) return
    const redirectActive = state.reddit.nukeHomeFeed || state.reddit.redirectHomeToFollowing
    if (!redirectActive) return

    const target = event.target as HTMLElement | null
    if (!target) return

    const anchor = target.closest<HTMLAnchorElement>(
      'a#reddit-logo, a[href="/"], a[href="/?feed=home"], li#home-posts a',
    )
    if (!anchor) return

    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
      return
    }

    event.preventDefault()
    event.stopPropagation()
    location.assign(resolveRedditTargetUrl(getEffectiveRedditTarget(state)))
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
