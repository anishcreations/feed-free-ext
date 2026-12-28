import { DEFAULT_BLUR_LEVEL } from './thumbnailBlur'
import type {
  FeedFreeState,
  YouTubeState,
  InstagramState,
  XState,
  LinkedInState,
  RedditState,
} from '../types'

export const CURRENT_VERSION = '1.9.0'

export const DEFAULT_YOUTUBE: YouTubeState = {
  nukeHomeFeed: false,
  redirectHomeToSubscriptions: false,
  nukeShorts: false,
  nukeSidebarRecs: false,
  centerPlayer: false,
  cleanPlayerSize: 'default',
  cleanPlayerCustomWidth: 1600,
  blurThumbnails: false,
  thumbnailBlurLevel: DEFAULT_BLUR_LEVEL,
  keepPlaylist: true,
  nukeComments: false,
  nukeEndScreens: false,
  nukeSubscriptions: false,
  nukeExplore: false,
  nukeReportHistory: false,
  nukeNotifications: false,
  nukeMoreFromYouTube: false,
  musicOnlyTogglePosition: {
    x: 0.96,
    y: 0.04,
  },
  musicOnlyMode: false,
  musicOnlyShowOverlay: true,
  grayMode: false,
  nukeShortsFromProfiles: false,
  nukeSearchShorts: false,
}

export const DEFAULT_INSTAGRAM: InstagramState = {
  allowExploreSearch: false,
  forceChronological: false,
  nukeMainFeed: false,
  nukeReels: false,
  nukeExplore: false,
  blockDMs: false,
  hideFloatingDMs: false,
  conflictRedirectTarget: 'profile',
  homeRedirectTarget: 'dms',
  grayMode: false,
  squareProfile: false,
  nukeNotifications: false,
  hideComments: false,
  nukeNotes: false,
  hideLikes: false,
  nukeStoriesHome: false,
  nukeStoriesEverywhere: false,
  nukeDashboard: false,
}

export const DEFAULT_X: XState = {
  nukeHomeFeed: false,
  forceFollowingTab: false,
  homeRedirectTarget: 'profile',
  blockMessages: false,
  nukePromoted: false,
  nukeTrends: false,
  nukeWhoToFollow: false,
  nukeExplore: false,
  nukeGrok: false,
  nukeMetrics: false,
  nukeNotifications: false,
  grayMode: false,
}

export const DEFAULT_LINKEDIN: LinkedInState = {
  nukeHomeFeed: false,
  homeRedirectTarget: 'jobs',
  nukePromoted: false,
  nukeNews: false,
  nukeSidebarRecs: false,
  nukeProfileSuggestions: false,
  nukeMessagingOverlay: false,
  nukeNotifications: false,
  nukeMetrics: false,
  grayMode: false,
}

export const DEFAULT_REDDIT: RedditState = {
  redirectHomeToFollowing: false,
  homeRedirectTarget: 'following',
  nukeHomeFeed: false,
  nukeRecommendedPosts: false,
  nukePromoted: false,
  nukePopularAndAll: false,
  nukeGames: false,
  nukeSidebarRecs: false,
  nukeRecentCommunities: false,
  nukeChat: false,
  nukeComments: false,
  nukeNotifications: false,
  grayMode: false,
}

export function createDefaultState(): FeedFreeState {
  return {
    version: CURRENT_VERSION,
    globalEnabled: true,
    youtube: {
      ...DEFAULT_YOUTUBE,
      musicOnlyTogglePosition: { ...DEFAULT_YOUTUBE.musicOnlyTogglePosition },
    },
    instagram: { ...DEFAULT_INSTAGRAM },
    x: { ...DEFAULT_X },
    linkedin: { ...DEFAULT_LINKEDIN },
    reddit: { ...DEFAULT_REDDIT },
  }
}

export const STORAGE_KEY = 'feedFreeState'
