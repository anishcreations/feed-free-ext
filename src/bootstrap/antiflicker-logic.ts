import { getActiveRules as getYouTubeRules } from '../content/youtube/rules'
import { getActiveRules as getInstagramRules } from '../content/instagram/rules'
import { getActiveRules as getXRules } from '../content/x/rules'
import { getActiveRules as getLinkedInRules } from '../content/linkedin/rules'
import { getActiveRules as getRedditRules } from '../content/reddit/rules'
import type { FeedFreeState, Platform, SelectorRule } from '../types'

export function detectPlatformFromHostname(hostname: string): Platform | null {
  const host = hostname.toLowerCase()
  if (host === 'youtube.com' || host === 'www.youtube.com') return 'youtube'
  if (host === 'instagram.com' || host === 'www.instagram.com') return 'instagram'
  if (host === 'x.com' || host === 'www.x.com' || host === 'twitter.com' || host === 'www.twitter.com') return 'x'
  if (host === 'linkedin.com' || host === 'www.linkedin.com') return 'linkedin'
  if (host === 'reddit.com' || host === 'www.reddit.com' || host === 'old.reddit.com' || host === 'sh.reddit.com') {
    return 'reddit'
  }
  return null
}

export function getEarlyRedirectUrl(
  state: FeedFreeState,
  platform: Platform,
  href: string,
  pathname: string,
  search = '',
): string | null {
  if (!state.globalEnabled) return null

  const clean = pathname.replace(/\/+$/, '') || '/'

  if (platform === 'youtube' && state.youtube.redirectHomeToSubscriptions && clean === '/') {
    return '/feed/subscriptions'
  }

  if (platform === 'x' && state.x.nukeHomeFeed && (clean === '/' || clean === '/home')) {
    if (state.x.homeRedirectTarget === 'bookmarks') return '/i/bookmarks'
    if (state.x.homeRedirectTarget === 'messages' && !state.x.blockMessages) return '/messages'
  }

  if (platform === 'linkedin' && state.linkedin.nukeHomeFeed && (clean === '/' || clean === '/feed')) {
    const target = state.linkedin.homeRedirectTarget || 'jobs'
    if (target === 'jobs') return '/jobs/'
    if (target === 'messaging') return '/messaging/'
    if (target === 'profile') return '/in/me/'
    if (target === 'network') return '/mynetwork/'
  }

  if (
    platform === 'reddit' &&
    (state.reddit.nukeHomeFeed || state.reddit.redirectHomeToFollowing) &&
    clean === '/'
  ) {
    const target = state.reddit.homeRedirectTarget || 'following'
    if (target === 'following') {
      const params = new URLSearchParams(search)
      if (params.get('feed') !== 'following') {
        const url = new URL(href)
        url.searchParams.set('feed', 'following')
        return url.toString()
      }
    } else if (target === 'profile') {
      return '/user/me/'
    }
  }

  return null
}

export function buildAntiflickerCSS(
  state: FeedFreeState,
  platform: Platform,
  pathname?: string,
  search?: string,
): string {
  let rules: Array<{ selectors: SelectorRule[] }>
  switch (platform) {
    case 'youtube':
      rules = getYouTubeRules(state)
      break
    case 'instagram':
      rules = getInstagramRules(state)
      break
    case 'x':
      rules = getXRules(state, pathname)
      break
    case 'linkedin':
      rules = getLinkedInRules(state, pathname)
      break
    case 'reddit':
      rules = getRedditRules(state, pathname, search)
      break
  }
  return rules
    .flatMap(({ selectors }) =>
      selectors.flatMap((rule) =>
        [rule.selector, ...rule.fallbacks].map((sel) => `${sel} { ${rule.property}: ${rule.value} !important; }`),
      ),
    )
    .join('\n')
}
