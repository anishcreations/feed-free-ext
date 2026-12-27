import { getSelectorEntries } from '../../config/selectors'
import { getEffectiveRedditTarget, isFollowingFeedUrl } from './redirect'
import type { FeedFreeState, SelectorRule } from '../../types'

export type RedditRuleKey =
  | 'homeFeed'
  | 'recommendedPosts'
  | 'promoted'
  | 'popularAndAll'
  | 'games'
  | 'sidebarRecs'
  | 'recentCommunities'
  | 'chat'
  | 'comments'
  | 'notifications'
  | 'grayMode'

export interface ActiveRedditRule {
  name: RedditRuleKey
  selectors: SelectorRule[]
}

const HOME_FEED_PATHS = new Set(['', '/', '/best', '/hot', '/new', '/top', '/rising', '/r/popular', '/r/all'])

export function isRedditHomeFeedPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return HOME_FEED_PATHS.has(clean)
}

export function getActiveRules(
  state: FeedFreeState,
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : '',
): ActiveRedditRule[] {
  const rules: ActiveRedditRule[] = []

  if (!state.globalEnabled) {
    if (state.reddit.grayMode) {
      rules.push({ name: 'grayMode', selectors: getSelectorEntries('reddit', 'grayMode') })
    }
    return rules
  }

  const onHomeFeedPath = isRedditHomeFeedPath(pathname)
  const wantsFollowing = getEffectiveRedditTarget(state) === 'following'
  const onFollowingFeed = wantsFollowing && isFollowingFeedUrl(search)

  if (state.reddit.nukeHomeFeed && onHomeFeedPath && !onFollowingFeed) {
    rules.push({ name: 'homeFeed', selectors: getSelectorEntries('reddit', 'homeFeed') })
  }
  if (state.reddit.nukeRecommendedPosts && onHomeFeedPath) {
    rules.push({ name: 'recommendedPosts', selectors: getSelectorEntries('reddit', 'recommendedPosts') })
  }
  if (state.reddit.nukePromoted) {
    rules.push({ name: 'promoted', selectors: getSelectorEntries('reddit', 'promoted') })
  }
  if (state.reddit.nukePopularAndAll) {
    rules.push({ name: 'popularAndAll', selectors: getSelectorEntries('reddit', 'popularAndAll') })
  }
  if (state.reddit.nukeGames) {
    rules.push({ name: 'games', selectors: getSelectorEntries('reddit', 'games') })
  }
  if (state.reddit.nukeSidebarRecs) {
    rules.push({ name: 'sidebarRecs', selectors: getSelectorEntries('reddit', 'sidebarRecs') })
  }
  if (state.reddit.nukeRecentCommunities) {
    rules.push({ name: 'recentCommunities', selectors: getSelectorEntries('reddit', 'recentCommunities') })
  }
  if (state.reddit.nukeChat) {
    rules.push({ name: 'chat', selectors: getSelectorEntries('reddit', 'chat') })
  }
  if (state.reddit.nukeComments) {
    rules.push({ name: 'comments', selectors: getSelectorEntries('reddit', 'comments') })
  }
  if (state.reddit.nukeNotifications) {
    rules.push({ name: 'notifications', selectors: getSelectorEntries('reddit', 'notifications') })
  }
  if (state.reddit.grayMode) {
    rules.push({ name: 'grayMode', selectors: getSelectorEntries('reddit', 'grayMode') })
  }

  return rules
}
