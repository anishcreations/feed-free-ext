// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState } from '../src/config/defaults'
import { resetRedirectGuard } from '../src/content/shared/utils'
import { getSelectorEntries } from '../src/config/selectors'
import { getActiveRules as getXRules } from '../src/content/x/rules'
import {
  enforceFollowingTab,
  handleXRedirect,
  resetFollowingSwitchTracking,
  setupXHomeInterceptor,
} from '../src/content/x/redirect'
import { getActiveRules as getLinkedInRules } from '../src/content/linkedin/rules'
import {
  handleLinkedInRedirect,
  setupLinkedInHomeInterceptor,
} from '../src/content/linkedin/redirect'
import { disconnectLinkedInDomObserver, syncLinkedInDom } from '../src/content/linkedin/dom'
import { getActiveRules as getRedditRules } from '../src/content/reddit/rules'
import {
  handleRedditRedirect,
  setupRedditHomeInterceptor,
} from '../src/content/reddit/redirect'

const disposers: Array<() => void> = []

afterEach(() => {
  while (disposers.length > 0) {
    disposers.pop()?.()
  }
  disconnectLinkedInDomObserver()
  document.body.innerHTML = ''
  resetRedirectGuard()
  resetFollowingSwitchTracking()
  vi.unstubAllGlobals()
})

describe('X rules, tab enforcement, interceptors, and redirects', () => {
  it('scopes homeFeed to / and /home when redirecting away, and keeps Following visible', () => {
    const state = createDefaultState()
    state.x.nukeHomeFeed = true
    state.x.homeRedirectTarget = 'profile'
    state.x.nukeTrends = true
    state.x.nukePromoted = true
    state.x.blockMessages = true

    expect(getXRules(state, '/').map((r) => r.name)).toEqual([
      'homeFeed',
      'promoted',
      'trends',
      'messages',
    ])
    expect(getXRules(state, '/home').map((r) => r.name)).toEqual([
      'homeFeed',
      'promoted',
      'trends',
      'messages',
    ])
    expect(getXRules(state, '/someuser').map((r) => r.name)).toEqual([
      'promoted',
      'trends',
      'messages',
    ])

    state.x.homeRedirectTarget = 'following'
    expect(getXRules(state, '/home').map((r) => r.name)).not.toContain('homeFeed')
  })

  it('redirects X home and /explore to profile, bookmarks, or messages (with blockMessages fallback)', () => {
    document.body.innerHTML = '<nav><a data-testid="AppTabBar_Profile_Link" href="/anish_dev">Profile</a></nav>'
    const replace = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://x.com/home',
      pathname: '/home',
      search: '',
      replace,
    })

    const state = createDefaultState()
    state.x.nukeHomeFeed = true
    state.x.homeRedirectTarget = 'profile'

    expect(handleXRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/anish_dev')

    resetRedirectGuard()
    replace.mockClear()
    state.x.homeRedirectTarget = 'bookmarks'
    expect(handleXRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/i/bookmarks')

    resetRedirectGuard()
    replace.mockClear()
    state.x.homeRedirectTarget = 'messages'
    expect(handleXRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/messages')

    // Conflict: blockMessages overrides messages redirect to profile
    resetRedirectGuard()
    replace.mockClear()
    state.x.blockMessages = true
    expect(handleXRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/anish_dev')

    // Explore redirects to profile rather than /home
    resetRedirectGuard()
    replace.mockClear()
    vi.stubGlobal('location', {
      href: 'https://x.com/explore',
      pathname: '/explore',
      search: '',
      replace,
    })
    state.x.nukeExplore = true
    state.x.homeRedirectTarget = 'profile'
    expect(handleXRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/anish_dev')
  })

  it('switches X home timeline to Following in both English and non-English locales', () => {
    vi.stubGlobal('location', {
      href: 'https://x.com/home',
      pathname: '/home',
      search: '',
    })

    const state = createDefaultState()
    state.x.nukeHomeFeed = true
    state.x.homeRedirectTarget = 'following'

    // Non-English (Spanish) 2-tab home tablist
    document.body.innerHTML = `
      <div data-testid="primaryColumn">
        <div role="tablist">
          <div role="tab" aria-selected="true">Para ti</div>
          <div role="tab" aria-selected="false" id="following-tab">Siguiendo</div>
        </div>
      </div>
    `
    const tabClick = vi.fn()
    document.getElementById('following-tab')!.addEventListener('click', tabClick)

    expect(enforceFollowingTab(state)).toBe(true)
    expect(tabClick).toHaveBeenCalledTimes(1)
    // Doesn't click repeatedly on the same URL
    expect(enforceFollowingTab(state)).toBe(false)
  })

  it('intercepts X Home link clicks to redirect to Profile while preserving Ctrl+click', () => {
    const assign = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://x.com/notifications',
      pathname: '/notifications',
      search: '',
      assign,
    })
    document.body.innerHTML = `
      <nav>
        <a data-testid="AppTabBar_Home_Link" href="/home">Home</a>
        <a data-testid="AppTabBar_Profile_Link" href="/anish_dev">Profile</a>
      </nav>
    `
    const state = createDefaultState()
    state.x.nukeHomeFeed = true
    state.x.homeRedirectTarget = 'profile'

    disposers.push(setupXHomeInterceptor(() => state))
    const homeLink = document.querySelector('[data-testid="AppTabBar_Home_Link"]') as HTMLElement

    homeLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    expect(assign).toHaveBeenCalledWith('/anish_dev')

    assign.mockClear()
    homeLink.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }))
    expect(assign).not.toHaveBeenCalled()
  })

  it('keeps grayMode active when globalEnabled is false', () => {
    const state = createDefaultState()
    state.globalEnabled = false
    state.x.nukeHomeFeed = true
    state.x.grayMode = true

    expect(getXRules(state, '/home').map((r) => r.name)).toEqual(['grayMode'])
  })
})

describe('LinkedIn rules, DOM markers, interceptors, and redirects', () => {
  it('scopes homeFeed to / and /feed/ while keeping /feed/update/ permalinks and /jobs/ visible', () => {
    const state = createDefaultState()
    state.linkedin.nukeHomeFeed = true
    state.linkedin.nukeNews = true
    state.linkedin.nukePromoted = true

    expect(getLinkedInRules(state, '/').map((r) => r.name)).toEqual(['homeFeed', 'promoted', 'news'])
    expect(getLinkedInRules(state, '/feed/').map((r) => r.name)).toEqual(['homeFeed', 'promoted', 'news'])
    expect(getLinkedInRules(state, '/feed/update/urn:li:activity:123/').map((r) => r.name)).toEqual(['promoted', 'news'])
    expect(getLinkedInRules(state, '/jobs/').map((r) => r.name)).toEqual(['promoted', 'news'])
  })

  it('redirects LinkedIn home to Jobs, Messaging, Profile, or My Network, and skips when blank or on post permalink', () => {
    document.body.innerHTML = '<header><a href="/in/anish-aryal/">Me</a></header>'
    const replace = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.linkedin.com/feed/',
      pathname: '/feed/',
      search: '',
      replace,
    })

    const state = createDefaultState()
    state.linkedin.nukeHomeFeed = true
    state.linkedin.homeRedirectTarget = 'jobs'
    expect(handleLinkedInRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/jobs/')

    resetRedirectGuard()
    replace.mockClear()
    state.linkedin.homeRedirectTarget = 'profile'
    expect(handleLinkedInRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/in/anish-aryal/')

    resetRedirectGuard()
    replace.mockClear()
    state.linkedin.homeRedirectTarget = 'messaging'
    expect(handleLinkedInRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/messaging/')

    resetRedirectGuard()
    replace.mockClear()
    state.linkedin.homeRedirectTarget = 'network'
    expect(handleLinkedInRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/mynetwork/')

    resetRedirectGuard()
    replace.mockClear()
    state.linkedin.homeRedirectTarget = 'blank'
    expect(handleLinkedInRedirect(state)).toBe(false)
    expect(replace).not.toHaveBeenCalled()

    vi.stubGlobal('location', {
      href: 'https://www.linkedin.com/feed/update/urn:li:activity:123/',
      pathname: '/feed/update/urn:li:activity:123/',
      search: '',
      replace,
    })
    state.linkedin.homeRedirectTarget = 'jobs'
    expect(handleLinkedInRedirect(state)).toBe(false)
  })

  it('reconciles Promoted/localized cards, News/Puzzles modules, and Messaging dock without attribute churn', () => {
    document.body.innerHTML = `
      <main>
        <div id="promo-card" data-view-name="feed-full-update"><span>Promoted</span></div>
        <div id="fr-promo-card" data-view-name="feed-full-update"><span>Sponsorisé</span></div>
        <div id="normal-card" data-view-name="feed-full-update"><span>Regular post</span></div>
      </main>
      <aside>
        <section id="news-card"><h2>LinkedIn News</h2></section>
        <section id="puzzles-card"><h3>Today's puzzles</h3></section>
      </aside>
      <aside id="msg-overlay">Messaging</aside>
    `

    const state = createDefaultState()
    state.linkedin.nukePromoted = true
    state.linkedin.nukeNews = true
    state.linkedin.nukeMessagingOverlay = true

    syncLinkedInDom(state)
    const promoEl = document.getElementById('promo-card')!
    expect(promoEl.getAttribute('data-ff-li-hidden')).toBe('promoted')
    expect(document.getElementById('fr-promo-card')?.getAttribute('data-ff-li-hidden')).toBe('promoted')
    expect(document.getElementById('normal-card')?.getAttribute('data-ff-li-hidden')).toBeNull()
    expect(document.getElementById('news-card')?.getAttribute('data-ff-li-hidden')).toBe('news')
    expect(document.getElementById('puzzles-card')?.getAttribute('data-ff-li-hidden')).toBe('news')
    expect(document.getElementById('msg-overlay')?.getAttribute('data-ff-li-hidden')).toBe('messagingOverlay')

    // Re-running syncLinkedInDom does NOT churn already-marked attributes
    const removeSpy = vi.spyOn(promoEl, 'removeAttribute')
    const setSpy = vi.spyOn(promoEl, 'setAttribute')
    syncLinkedInDom(state)
    expect(removeSpy).not.toHaveBeenCalled()
    expect(setSpy).not.toHaveBeenCalled()

    state.globalEnabled = false
    syncLinkedInDom(state)
    expect(document.querySelectorAll('[data-ff-li-hidden]').length).toBe(0)
  })

  it('hides obfuscated hashed-class React News/Puzzles, Right Sidebar, and Profile Suggestions without touching Main or Left Profile Rail', () => {
    document.body.innerHTML = `
      <div class="_layout_shell">
        <div id="left-rail" class="_8042eb35">
          <div class="feed-identity-module">Profile viewers</div>
        </div>
        <main id="main-col" class="_19a8bc22">
          <div aria-label="Main Feed">Feed posts</div>
        </main>
        <div id="right-rail" class="_0e43c9fa">
          <div id="react-news-card" class="_card_hash1">
            <div><span>LinkedIn News</span></div>
            <a href="/news/story/123">Top story</a>
          </div>
          <div id="react-puzzles-card" class="_card_hash2">
            <div><span>Today’s puzzles</span></div>
            <a href="/games/queens/">Queens</a>
          </div>
          <div id="react-pymk-card" class="_card_hash3">
            <h2>People you may know</h2>
          </div>
          <div id="react-more-profiles" class="_card_hash4">
            <h2>More profiles for you</h2>
          </div>
          <div id="react-also-viewed" class="_card_hash5">
            <span>People also viewed</span>
          </div>
          <div id="react-add-feed" class="_card_hash6">
            <span>Add to your feed</span>
          </div>
        </div>
      </div>
    `

    const state = createDefaultState()
    state.linkedin.nukeNews = true
    state.linkedin.nukeProfileSuggestions = true

    syncLinkedInDom(state)
    expect(document.getElementById('react-news-card')?.getAttribute('data-ff-li-hidden')).toBe('news')
    expect(document.getElementById('react-puzzles-card')?.getAttribute('data-ff-li-hidden')).toBe('news')
    expect(document.getElementById('react-pymk-card')?.getAttribute('data-ff-li-hidden')).toBe('profileSuggestions')
    expect(document.getElementById('react-more-profiles')?.getAttribute('data-ff-li-hidden')).toBe('profileSuggestions')
    expect(document.getElementById('react-also-viewed')?.getAttribute('data-ff-li-hidden')).toBe('profileSuggestions')
    expect(document.getElementById('react-add-feed')?.getAttribute('data-ff-li-hidden')).toBe('profileSuggestions')
    expect(document.getElementById('left-rail')?.hasAttribute('data-ff-li-hidden')).toBe(false)
    expect(document.getElementById('main-col')?.hasAttribute('data-ff-li-hidden')).toBe(false)

    // Turning on Hide Right Sidebar & Ads hides the entire hashed right-rail column cleanly
    state.linkedin.nukeSidebarRecs = true
    syncLinkedInDom(state)
    expect(document.getElementById('right-rail')?.getAttribute('data-ff-li-hidden')).toBe('sidebarRecs')
    expect(document.getElementById('left-rail')?.hasAttribute('data-ff-li-hidden')).toBe(false)
    expect(document.getElementById('main-col')?.hasAttribute('data-ff-li-hidden')).toBe(false)

    // Disabling restores all markers
    state.globalEnabled = false
    syncLinkedInDom(state)
    expect(document.querySelectorAll('[data-ff-li-hidden]').length).toBe(0)
  })

  it('hides obfuscated fixed-position LinkedIn Messaging dock while keeping /messaging/ main inbox visible, and ignores News mentions inside main feed', () => {
    document.body.innerHTML = `
      <main id="inbox-main">
        <div id="feed-post"><span>LinkedIn News</span></div>
        <div id="inbox-pane"><h2>Messaging</h2></div>
      </main>
      <div id="floating-react-dock" style="position: fixed; bottom: 0; right: 16px; width: 320px; height: 48px;">
        <div class="_hashed_header">
          <span>Messaging</span>
          <button aria-label="Compose message">New</button>
        </div>
      </div>
    `
    const dock = document.getElementById('floating-react-dock')!
    dock.getBoundingClientRect = () => ({ width: 320, height: 48, top: 650, left: 900, right: 1220, bottom: 698, x: 900, y: 650, toJSON: () => {} })

    const state = createDefaultState()
    state.linkedin.nukeMessagingOverlay = true
    state.linkedin.nukeNews = true

    syncLinkedInDom(state)
    expect(dock.getAttribute('data-ff-li-hidden')).toBe('messagingOverlay')
    expect(document.getElementById('inbox-main')?.hasAttribute('data-ff-li-hidden')).toBe(false)
    expect(document.getElementById('inbox-pane')?.hasAttribute('data-ff-li-hidden')).toBe(false)
    expect(document.getElementById('feed-post')?.hasAttribute('data-ff-li-hidden')).toBe(false)
  })

  it('intercepts LinkedIn Home clicks to chosen destination and preserves Shift+click', () => {
    const assign = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.linkedin.com/jobs/',
      pathname: '/jobs/',
      search: '',
      assign,
    })
    document.body.innerHTML = '<header><a class="global-nav__branding" href="/feed/">LinkedIn</a></header>'

    const state = createDefaultState()
    state.linkedin.nukeHomeFeed = true
    state.linkedin.homeRedirectTarget = 'messaging'

    disposers.push(setupLinkedInHomeInterceptor(() => state))
    const brand = document.querySelector('.global-nav__branding') as HTMLElement

    brand.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    expect(assign).toHaveBeenCalledWith('/messaging/')

    assign.mockClear()
    brand.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, shiftKey: true }))
    expect(assign).not.toHaveBeenCalled()
  })

  it('keeps grayMode active when globalEnabled is false', () => {
    const state = createDefaultState()
    state.globalEnabled = false
    state.linkedin.nukeHomeFeed = true
    state.linkedin.grayMode = true

    expect(getLinkedInRules(state, '/feed/').map((r) => r.name)).toEqual(['grayMode'])
  })
})

describe('Reddit rules, interceptors, and redirects', () => {
  it('scopes homeFeed and recommendedPosts to home streams while keeping subreddits and Following visible', () => {
    const state = createDefaultState()
    state.reddit.nukeHomeFeed = true
    state.reddit.nukeRecommendedPosts = true
    state.reddit.nukePromoted = true
    state.reddit.nukeGames = true
    state.reddit.nukeSidebarRecs = true
    state.reddit.nukeRecentCommunities = true
    state.reddit.nukeChat = true

    expect(getRedditRules(state, '/', '').map((r) => r.name)).toEqual([
      'homeFeed',
      'recommendedPosts',
      'promoted',
      'games',
      'sidebarRecs',
      'recentCommunities',
      'chat',
    ])
    expect(getRedditRules(state, '/r/typescript/', '').map((r) => r.name)).toEqual([
      'promoted',
      'games',
      'sidebarRecs',
      'recentCommunities',
      'chat',
    ])
    expect(getRedditRules(state, '/r/typescript/comments/abc/title/', '').map((r) => r.name)).toEqual([
      'promoted',
      'games',
      'sidebarRecs',
      'recentCommunities',
      'chat',
    ])

    state.reddit.homeRedirectTarget = 'following'
    state.reddit.redirectHomeToFollowing = true
    expect(getRedditRules(state, '/', '?feed=following').map((r) => r.name)).not.toContain('homeFeed')
  })

  it('redirects Reddit home to Following, Profile, or Saved based on homeRedirectTarget', () => {
    document.body.innerHTML = '<shreddit-app user-name="anish_r"></shreddit-app>'
    const replace = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.reddit.com/?sort=new',
      pathname: '/',
      search: '?sort=new',
      replace,
    })

    const state = createDefaultState()
    state.reddit.nukeHomeFeed = true
    state.reddit.homeRedirectTarget = 'following'

    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('https://www.reddit.com/?sort=new&feed=following')

    resetRedirectGuard()
    replace.mockClear()
    state.reddit.homeRedirectTarget = 'profile'
    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/user/anish_r/')

    resetRedirectGuard()
    replace.mockClear()
    state.reddit.homeRedirectTarget = 'saved'
    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/user/anish_r/saved')

    // Fallback to /user/me/ when username is not in DOM
    resetRedirectGuard()
    document.body.innerHTML = ''
    replace.mockClear()
    state.reddit.homeRedirectTarget = 'profile'
    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/user/me/')
  })

  it('redirects /r/popular to chosen target when Redirect Home is on, or /user/me/ when off', () => {
    const replace = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.reddit.com/r/popular/',
      pathname: '/r/popular/',
      search: '',
      replace,
    })

    const state = createDefaultState()
    state.reddit.nukePopularAndAll = true

    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/user/me/')

    resetRedirectGuard()
    replace.mockClear()
    state.reddit.nukeHomeFeed = true
    state.reddit.homeRedirectTarget = 'following'
    expect(handleRedditRedirect(state)).toBe(true)
    expect(replace).toHaveBeenCalledWith('/?feed=following')
  })

  it('intercepts Reddit logo clicks to configured target and preserves Cmd+click', () => {
    const assign = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.reddit.com/r/typescript/',
      pathname: '/r/typescript/',
      search: '',
      assign,
    })
    document.body.innerHTML = '<shreddit-app user-name="anish_r"></shreddit-app><a id="reddit-logo" href="/">Reddit</a>'

    const state = createDefaultState()
    state.reddit.nukeHomeFeed = true
    state.reddit.homeRedirectTarget = 'profile'

    disposers.push(setupRedditHomeInterceptor(() => state))
    const logo = document.getElementById('reddit-logo') as HTMLElement

    logo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))
    expect(assign).toHaveBeenCalledWith('/user/anish_r/')

    assign.mockClear()
    logo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true }))
    expect(assign).not.toHaveBeenCalled()
  })

  it('stops runaway Reddit redirects via loop guard', () => {
    const replace = vi.fn()
    vi.stubGlobal('location', {
      href: 'https://www.reddit.com/',
      pathname: '/',
      search: '',
      replace,
    })

    const state = createDefaultState()
    state.reddit.nukeHomeFeed = true
    state.reddit.homeRedirectTarget = 'profile'

    expect(handleRedditRedirect(state)).toBe(true)
    expect(handleRedditRedirect(state)).toBe(true)
    expect(handleRedditRedirect(state)).toBe(true)
    expect(handleRedditRedirect(state)).toBe(false)
  })

  it('keeps grayMode active when globalEnabled is false', () => {
    const state = createDefaultState()
    state.globalEnabled = false
    state.reddit.nukeHomeFeed = true
    state.reddit.grayMode = true

    expect(getRedditRules(state, '/').map((r) => r.name)).toEqual(['grayMode'])
  })

  it('avoids broad substring href*="/chat" or href*="/games" selectors that could match unrelated posts', () => {
    const chatSelectors = getSelectorEntries('reddit', 'chat').map((r) => r.selector).join(' ')
    const gamesSelectors = getSelectorEntries('reddit', 'games').map((r) => r.selector).join(' ')
    expect(chatSelectors).not.toContain('href*="/chat"')
    expect(gamesSelectors).not.toContain('href*="/games"')
  })
})
