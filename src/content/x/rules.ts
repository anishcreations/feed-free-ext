import { getSelectorEntries } from '../../config/selectors'
import { getEffectiveXRedirectTarget, isXHomePath } from './redirect'
import type { FeedFreeState, SelectorRule } from '../../types'

export type XRuleKey =
  | 'homeFeed'
  | 'promoted'
  | 'trends'
  | 'whoToFollow'
  | 'explore'
  | 'grok'
  | 'metrics'
  | 'notifications'
  | 'messages'
  | 'grayMode'

export interface ActiveXRule {
  name: XRuleKey
  selectors: SelectorRule[]
}

export { isXHomePath }

export function getActiveRules(
  state: FeedFreeState,
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
): ActiveXRule[] {
  const rules: ActiveXRule[] = []

  if (!state.globalEnabled) {
    if (state.x.grayMode) {
      rules.push({ name: 'grayMode', selectors: getSelectorEntries('x', 'grayMode') })
    }
    return rules
  }

  const effectiveTarget = getEffectiveXRedirectTarget(state)
  if (state.x.nukeHomeFeed && isXHomePath(pathname) && effectiveTarget !== 'following') {
    rules.push({ name: 'homeFeed', selectors: getSelectorEntries('x', 'homeFeed') })
  }
  if (state.x.nukePromoted) {
    rules.push({ name: 'promoted', selectors: getSelectorEntries('x', 'promoted') })
  }
  if (state.x.nukeTrends) {
    rules.push({ name: 'trends', selectors: getSelectorEntries('x', 'trends') })
  }
  if (state.x.nukeWhoToFollow) {
    rules.push({ name: 'whoToFollow', selectors: getSelectorEntries('x', 'whoToFollow') })
  }
  if (state.x.nukeExplore) {
    rules.push({ name: 'explore', selectors: getSelectorEntries('x', 'explore') })
  }
  if (state.x.nukeGrok) {
    rules.push({ name: 'grok', selectors: getSelectorEntries('x', 'grok') })
  }
  if (state.x.nukeMetrics) {
    rules.push({ name: 'metrics', selectors: getSelectorEntries('x', 'metrics') })
  }
  if (state.x.nukeNotifications) {
    rules.push({ name: 'notifications', selectors: getSelectorEntries('x', 'notifications') })
  }
  if (state.x.blockMessages) {
    rules.push({ name: 'messages', selectors: getSelectorEntries('x', 'messages') })
  }
  if (state.x.grayMode) {
    rules.push({ name: 'grayMode', selectors: getSelectorEntries('x', 'grayMode') })
  }

  return rules
}
