export type CleanPlayerSize = 'default' | 'wide' | 'full' | 'custom'

export interface YouTubeState {
  nukeHomeFeed: boolean
  redirectHomeToSubscriptions: boolean
  nukeShorts: boolean
  nukeSidebarRecs: boolean
  centerPlayer: boolean
  cleanPlayerSize: CleanPlayerSize
  cleanPlayerCustomWidth: number
  blurThumbnails: boolean
  thumbnailBlurLevel: number
  keepPlaylist: boolean
  nukeComments: boolean
  nukeEndScreens: boolean
  nukeSubscriptions: boolean
  nukeExplore: boolean
  nukeReportHistory: boolean
  nukeNotifications: boolean
  nukeMoreFromYouTube: boolean
  musicOnlyTogglePosition: {
    x: number
    y: number
  }
  musicOnlyMode: boolean
  musicOnlyShowOverlay: boolean
  grayMode: boolean
  nukeShortsFromProfiles: boolean
  nukeSearchShorts: boolean
}

export interface InstagramState {
  allowExploreSearch: boolean
  forceChronological: boolean
  nukeMainFeed: boolean
  nukeReels: boolean
  nukeExplore: boolean
  blockDMs: boolean
  hideFloatingDMs: boolean
  conflictRedirectTarget: 'profile' | 'saved'
  homeRedirectTarget: 'following' | 'dms' | 'profile' | 'saved'
  grayMode: boolean
  squareProfile: boolean
  nukeNotifications: boolean
  hideComments: boolean
  nukeNotes: boolean
  hideLikes: boolean
  nukeStoriesHome: boolean
  nukeStoriesEverywhere: boolean
  nukeDashboard: boolean
}

export interface XState {
  nukeHomeFeed: boolean
  forceFollowingTab: boolean
  homeRedirectTarget: 'profile' | 'following' | 'bookmarks' | 'messages'
  blockMessages: boolean
  nukePromoted: boolean
  nukeTrends: boolean
  nukeWhoToFollow: boolean
  nukeExplore: boolean
  nukeGrok: boolean
  nukeMetrics: boolean
  nukeNotifications: boolean
  grayMode: boolean
}

export interface LinkedInState {
  nukeHomeFeed: boolean
  homeRedirectTarget: 'jobs' | 'messaging' | 'profile' | 'network' | 'blank'
  nukePromoted: boolean
  nukeNews: boolean
  nukeSidebarRecs: boolean
  nukeProfileSuggestions: boolean
  nukeMessagingOverlay: boolean
  nukeNotifications: boolean
  nukeMetrics: boolean
  grayMode: boolean
}

export interface RedditState {
  redirectHomeToFollowing: boolean
  homeRedirectTarget: 'following' | 'profile' | 'saved'
  nukeHomeFeed: boolean
  nukeRecommendedPosts: boolean
  nukePromoted: boolean
  nukePopularAndAll: boolean
  nukeGames: boolean
  nukeSidebarRecs: boolean
  nukeRecentCommunities: boolean
  nukeChat: boolean
  nukeComments: boolean
  nukeNotifications: boolean
  grayMode: boolean
}

export interface FeedFreeState {
  version: string
  globalEnabled: boolean
  youtube: YouTubeState
  instagram: InstagramState
  x: XState
  linkedin: LinkedInState
  reddit: RedditState
}

export type Platform = 'youtube' | 'instagram' | 'x' | 'linkedin' | 'reddit'

export type TogglePath =
  | 'globalEnabled'
  | `youtube.${keyof YouTubeState}`
  | `instagram.${keyof InstagramState}`
  | `x.${keyof XState}`
  | `linkedin.${keyof LinkedInState}`
  | `reddit.${keyof RedditState}`

export interface SelectorRule {
  selector: string
  fallbacks: string[]
  property: string
  value: string
}

export type SelectorMap = Record<string, SelectorRule | SelectorRule[]>
