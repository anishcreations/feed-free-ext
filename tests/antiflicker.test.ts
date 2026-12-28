import { describe, expect, it } from 'vitest'
import { createDefaultState } from '../src/config/defaults'
import {
  buildAntiflickerCSS,
  detectPlatformFromHostname,
  getEarlyRedirectUrl,
} from '../src/bootstrap/antiflicker-logic'

describe('antiflicker hostname detection', () => {
  it.each([
    ['youtube.com', 'youtube'],
    ['www.youtube.com', 'youtube'],
    ['YOUTUBE.COM', 'youtube'],
    ['instagram.com', 'instagram'],
    ['www.instagram.com', 'instagram'],
    ['x.com', 'x'],
    ['www.x.com', 'x'],
    ['twitter.com', 'x'],
    ['www.twitter.com', 'x'],
    ['linkedin.com', 'linkedin'],
    ['www.linkedin.com', 'linkedin'],
    ['reddit.com', 'reddit'],
    ['www.reddit.com', 'reddit'],
    ['old.reddit.com', 'reddit'],
    ['sh.reddit.com', 'reddit'],
    ['notyoutube.com', null],
    ['youtube.com.evil.com', null],
    ['myreddit.com', null],
    ['example.com', null],
  ])('detects %s as %s', (host, expected) => {
    expect(detectPlatformFromHostname(host)).toBe(expected)
  })
})

describe('antiflicker early redirects', () => {
  it('computes early redirect for YouTube home only when enabled', () => {
    const state = createDefaultState()
    state.youtube.redirectHomeToSubscriptions = true

    expect(getEarlyRedirectUrl(state, 'youtube', 'https://www.youtube.com/', '/')).toBe('/feed/subscriptions')
    expect(getEarlyRedirectUrl(state, 'youtube', 'https://www.youtube.com/watch?v=1', '/watch')).toBeNull()

    state.globalEnabled = false
    expect(getEarlyRedirectUrl(state, 'youtube', 'https://www.youtube.com/', '/')).toBeNull()
  })

  it('computes early redirects for X bookmarks and unblocked messages, skipping profile', () => {
    const state = createDefaultState()
    state.x.nukeHomeFeed = true

    state.x.homeRedirectTarget = 'profile'
    expect(getEarlyRedirectUrl(state, 'x', 'https://x.com/home', '/home')).toBeNull()

    state.x.homeRedirectTarget = 'bookmarks'
    expect(getEarlyRedirectUrl(state, 'x', 'https://x.com/home', '/home')).toBe('/i/bookmarks')

    state.x.homeRedirectTarget = 'messages'
    expect(getEarlyRedirectUrl(state, 'x', 'https://x.com/', '/')).toBe('/messages')

    state.x.blockMessages = true
    expect(getEarlyRedirectUrl(state, 'x', 'https://x.com/', '/')).toBeNull()
  })

  it('computes early redirects for LinkedIn feed while preserving post permalinks and blank mode', () => {
    const state = createDefaultState()
    state.linkedin.nukeHomeFeed = true

    state.linkedin.homeRedirectTarget = 'jobs'
    expect(getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/feed/', '/feed/')).toBe('/jobs/')

    state.linkedin.homeRedirectTarget = 'messaging'
    expect(getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/', '/')).toBe('/messaging/')

    state.linkedin.homeRedirectTarget = 'profile'
    expect(getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/feed', '/feed')).toBe('/in/me/')

    state.linkedin.homeRedirectTarget = 'network'
    expect(getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/', '/')).toBe('/mynetwork/')

    state.linkedin.homeRedirectTarget = 'blank'
    expect(getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/feed/', '/feed/')).toBeNull()

    state.linkedin.homeRedirectTarget = 'jobs'
    expect(
      getEarlyRedirectUrl(state, 'linkedin', 'https://www.linkedin.com/feed/update/urn:li:activity:1/', '/feed/update/urn:li:activity:1/'),
    ).toBeNull()
  })

  it('computes early redirects for Reddit Following and Profile without looping', () => {
    const state = createDefaultState()
    state.reddit.nukeHomeFeed = true

    state.reddit.homeRedirectTarget = 'following'
    expect(
      getEarlyRedirectUrl(state, 'reddit', 'https://www.reddit.com/?sort=new', '/', '?sort=new'),
    ).toBe('https://www.reddit.com/?sort=new&feed=following')
    expect(
      getEarlyRedirectUrl(state, 'reddit', 'https://www.reddit.com/?feed=following', '/', '?feed=following'),
    ).toBeNull()

    state.reddit.homeRedirectTarget = 'profile'
    expect(getEarlyRedirectUrl(state, 'reddit', 'https://www.reddit.com/', '/', '')).toBe('/user/me/')
  })
})

describe('antiflicker early CSS generation', () => {
  it('builds CSS for all 5 platforms and respects route scoping', () => {
    const state = createDefaultState()
    state.youtube.nukeHomeFeed = true
    state.x.nukeTrends = true
    state.linkedin.nukeNews = true
    state.reddit.nukeHomeFeed = true

    expect(buildAntiflickerCSS(state, 'youtube')).toContain('ytd-browse[page-subtype="home"]')
    expect(buildAntiflickerCSS(state, 'x', '/home')).toContain('Trending now')
    expect(buildAntiflickerCSS(state, 'linkedin', '/feed/')).toContain('#feed-news-module')
    expect(buildAntiflickerCSS(state, 'reddit', '/', '')).toContain('shreddit-feed')
    expect(buildAntiflickerCSS(state, 'reddit', '/r/typescript/', '')).toBe('')
  })
})
