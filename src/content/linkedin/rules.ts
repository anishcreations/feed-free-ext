import { getSelectorEntries } from '../../config/selectors'
import { isLinkedInFeedPath } from './redirect'
import type { FeedFreeState, SelectorRule } from '../../types'

export type LinkedInRuleKey =
  | 'homeFeed'
  | 'promoted'
  | 'news'
  | 'sidebarRecs'
  | 'profileSuggestions'
  | 'messagingOverlay'
  | 'notifications'
  | 'metrics'
  | 'grayMode'

export interface ActiveLinkedInRule {
  name: LinkedInRuleKey
  selectors: SelectorRule[]
}

export { isLinkedInFeedPath }

export function getActiveRules(
  state: FeedFreeState,
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
): ActiveLinkedInRule[] {
  const rules: ActiveLinkedInRule[] = []

  if (!state.globalEnabled) {
    if (state.linkedin.grayMode) {
      rules.push({ name: 'grayMode', selectors: getSelectorEntries('linkedin', 'grayMode') })
    }
    return rules
  }

  if (state.linkedin.nukeHomeFeed && isLinkedInFeedPath(pathname)) {
    rules.push({ name: 'homeFeed', selectors: getSelectorEntries('linkedin', 'homeFeed') })
  }
  if (state.linkedin.nukePromoted) {
    rules.push({ name: 'promoted', selectors: getSelectorEntries('linkedin', 'promoted') })
  }
  if (state.linkedin.nukeNews) {
    rules.push({ name: 'news', selectors: getSelectorEntries('linkedin', 'news') })
  }
  if (state.linkedin.nukeSidebarRecs) {
    rules.push({ name: 'sidebarRecs', selectors: getSelectorEntries('linkedin', 'sidebarRecs') })
  }
  if (state.linkedin.nukeProfileSuggestions) {
    rules.push({ name: 'profileSuggestions', selectors: getSelectorEntries('linkedin', 'profileSuggestions') })
  }
  if (state.linkedin.nukeMessagingOverlay) {
    rules.push({ name: 'messagingOverlay', selectors: getSelectorEntries('linkedin', 'messagingOverlay') })
  }
  if (state.linkedin.nukeNotifications) {
    rules.push({ name: 'notifications', selectors: getSelectorEntries('linkedin', 'notifications') })
  }
  if (state.linkedin.nukeMetrics) {
    rules.push({ name: 'metrics', selectors: getSelectorEntries('linkedin', 'metrics') })
  }
  if (state.linkedin.grayMode) {
    rules.push({ name: 'grayMode', selectors: getSelectorEntries('linkedin', 'grayMode') })
  }

  return rules
}
