import type { FeedFreeState } from '../../types'

const MARKER_ATTR = 'data-ff-li-hidden'
const PROTECTED_SELECTOR =
  'main, [role="main"], header, nav, [aria-label^="Main Feed"], [data-testid="mainFeed"], .feed-identity-module'
const RAIL_CONTAINER_SELECTOR =
  'aside, [role="complementary"], [data-view-name*="right-rail"], [data-testid*="right-rail"]'

const PROMOTED_LABELS = new Set([
  'promoted',
  'suggested',
  'sponsored',
  'promocionado',
  'sponsorisé',
  'anzeige',
  'promosso',
  'promovido',
  'プロモーション',
])

const NEWS_HEADING_RE =
  /\b(linkedin news|trending now|today's puzzles?|puzzle games?|linkedin games|daily puzzles?|daily games|noticias de linkedin|actualités linkedin|linkedin nachrichten)\b/i

const PROFILE_SUGGESTIONS_RE =
  /^(people you may know|more profiles for you|people also viewed|people who viewed|you might like|pages you might like|explore premium profiles|people you may want to connect with|add to your feed|grow your network|profiles for you|personas que quizá conozcas|vous connaissez peut-être|personen, die sie kennen könnten|persone che potresti conoscere)/i

const RIGHT_RAIL_ANCHOR_HEADING_RE =
  /^(linkedin news|trending now|today's puzzles?|today's puzzle games|today's games|puzzles|daily games|add to your feed|promoted)/i

const MESSAGING_DOCK_TEXT_RE = /^(messaging|mensajes|messagerie|nachrichten)$/i

function normalizeText(raw: string): string {
  return raw
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function containsProtectedRegion(el: HTMLElement): boolean {
  if (el === document.body || el === document.documentElement || el.id === 'root') return true
  if (el.matches(PROTECTED_SELECTOR)) return true
  return el.querySelector(PROTECTED_SELECTOR) !== null
}

function isLeftProfileRail(el: HTMLElement): boolean {
  if (el.querySelector('.feed-identity-module')) return true
  const text = normalizeText(el.textContent || '')
  return text.includes('profile viewers') && text.includes('saved items')
}

function findRightRailColumn(anchor: HTMLElement): HTMLElement | null {
  const rail = anchor.closest<HTMLElement>(RAIL_CONTAINER_SELECTOR)
  if (rail && !containsProtectedRegion(rail) && !isLeftProfileRail(rail)) {
    return rail
  }

  let curr: HTMLElement | null = anchor
  let best: HTMLElement | null = null
  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (containsProtectedRegion(curr) || isLeftProfileRail(curr)) break
    best = curr
    const parent: HTMLElement | null = curr.parentElement
    if (!parent) break
    if (parent.matches(RAIL_CONTAINER_SELECTOR)) {
      if (!containsProtectedRegion(parent) && !isLeftProfileRail(parent)) {
        return parent
      }
      return best
    }
    if (parent.querySelector('main, [role="main"], [data-testid="mainFeed"]')) {
      return best
    }
    curr = parent
  }
  return best
}

function findWidgetCard(anchor: HTMLElement): HTMLElement | null {
  const semanticCard = anchor.closest<HTMLElement>(
    'section, .artdeco-card, [data-view-name*="module"], [data-view-name*="card"]',
  )
  if (semanticCard && !containsProtectedRegion(semanticCard) && !isLeftProfileRail(semanticCard)) {
    return semanticCard
  }

  const railColumn = findRightRailColumn(anchor)
  let curr: HTMLElement | null = anchor.parentElement
  let candidate: HTMLElement | null = null

  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (curr === railColumn || curr.matches(RAIL_CONTAINER_SELECTOR)) break
    if (containsProtectedRegion(curr) || isLeftProfileRail(curr)) break
    candidate = curr
    const parent: HTMLElement | null = curr.parentElement
    if (!parent) break
    if (parent === railColumn || parent.matches(RAIL_CONTAINER_SELECTOR)) {
      return candidate
    }
    curr = parent
  }

  return candidate
}

function findFixedMessagingDock(anchor: HTMLElement): HTMLElement | null {
  if (anchor.closest('header, nav, main, [role="main"]')) return null
  let curr: HTMLElement | null = anchor
  let outermostFixed: HTMLElement | null = null

  while (curr && curr !== document.body && curr !== document.documentElement && curr.id !== 'root') {
    if (containsProtectedRegion(curr)) break
    const style = window.getComputedStyle(curr)
    if (style.position === 'fixed') {
      const box = curr.getBoundingClientRect()
      const isFullScreen =
        window.innerWidth > 0 &&
        window.innerHeight > 0 &&
        box.width > window.innerWidth * 0.85 &&
        box.height > window.innerHeight * 0.85
      if (!isFullScreen) {
        outermostFixed = curr
      }
    }
    curr = curr.parentElement
  }

  return outermostFixed
}

function reconcileCategory(category: string, nextTargets: Set<HTMLElement>): void {
  const existing = document.querySelectorAll<HTMLElement>(`[${MARKER_ATTR}="${category}"]`)
  existing.forEach((el) => {
    if (!nextTargets.has(el)) {
      el.removeAttribute(MARKER_ATTR)
    }
  })
  nextTargets.forEach((el) => {
    if (el.getAttribute(MARKER_ATTR) !== category) {
      el.setAttribute(MARKER_ATTR, category)
    }
  })
}

let observer: MutationObserver | null = null
let frame: number | null = null
let currentState: FeedFreeState | null = null

function scan(state: FeedFreeState): void {
  if (!state.globalEnabled) {
    document.querySelectorAll<HTMLElement>(`[${MARKER_ATTR}]`).forEach((el) => {
      el.removeAttribute(MARKER_ATTR)
    })
    return
  }

  // 1. Promoted & Suggested feed cards
  const promotedTargets = new Set<HTMLElement>()
  if (state.linkedin.nukePromoted) {
    const cards = document.querySelectorAll<HTMLElement>(
      'main [data-view-name="feed-full-update"], main .feed-shared-update-v2, main div[data-urn^="urn:li:activity:"], main [role="listitem"]',
    )
    cards.forEach((card) => {
      const labels = card.querySelectorAll<HTMLElement>('span, p, div')
      for (const label of labels) {
        if (label.children.length > 0) continue
        const text = normalizeText(label.textContent || '')
        if (PROMOTED_LABELS.has(text)) {
          promotedTargets.add(card)
          break
        }
      }
    })
  }
  reconcileCategory('promoted', promotedTargets)

  // 2. LinkedIn News & Today's Puzzles modules (Ember + obfuscated React DOM, outside main feed)
  const newsTargets = new Set<HTMLElement>()
  if (state.linkedin.nukeNews) {
    const labels = document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, span, strong, div')
    labels.forEach((el) => {
      if (el.closest('header, nav, main, [role="main"]')) return
      if (el.tagName === 'DIV' && el.children.length > 0) return
      const text = normalizeText(el.textContent || '')
      if (!text || text.length > 80) return
      if (!NEWS_HEADING_RE.test(text)) return
      const card = findWidgetCard(el)
      if (card) newsTargets.add(card)
    })

    const gameOrNewsLinks = document.querySelectorAll<HTMLElement>(
      'a[href*="/games/"], a[href="/games"], a[href*="/news/story/"]',
    )
    gameOrNewsLinks.forEach((link) => {
      if (link.closest('header, nav, main, [role="main"]')) return
      const card = findWidgetCard(link)
      if (card) newsTargets.add(card)
    })
  }
  reconcileCategory('news', newsTargets)

  // 3. Right Sidebar & Ads (supports semantic <aside> and hashed React <div> columns)
  const sidebarTargets = new Set<HTMLElement>()
  if (state.linkedin.nukeSidebarRecs) {
    document
      .querySelectorAll<HTMLElement>(
        'aside.scaffold-layout__aside, [role="complementary"], [data-view-name*="right-rail"], [data-testid*="right-rail"]',
      )
      .forEach((el) => {
        if (!containsProtectedRegion(el) && !isLeftProfileRail(el)) {
          sidebarTargets.add(el)
        }
      })

    const railAnchors = document.querySelectorAll<HTMLElement>(
      'a[href*="/games/"], a[href*="/news/story/"], a[href*="ad_choices"], iframe[title*="advertisement" i]',
    )
    railAnchors.forEach((anchor) => {
      if (anchor.closest('header, nav, main, [role="main"]')) return
      const col = findRightRailColumn(anchor)
      if (col) sidebarTargets.add(col)
    })

    const headingAnchors = document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, span, strong')
    headingAnchors.forEach((el) => {
      if (el.closest('header, nav, main, [role="main"]')) return
      const text = normalizeText(el.textContent || '')
      if (!text || text.length > 80) return
      if (!RIGHT_RAIL_ANCHOR_HEADING_RE.test(text)) return
      const col = findRightRailColumn(el)
      if (col) sidebarTargets.add(col)
    })
  }
  reconcileCategory('sidebarRecs', sidebarTargets)

  // 4. Profile Suggestions (People you may know, More profiles for you, People also viewed, Add to your feed)
  const suggestionTargets = new Set<HTMLElement>()
  if (state.linkedin.nukeProfileSuggestions) {
    const headings = document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, span, strong')
    headings.forEach((el) => {
      if (el.closest('header, nav')) return
      const text = normalizeText(el.textContent || '')
      if (!text || text.length > 90) return
      if (!PROFILE_SUGGESTIONS_RE.test(text)) return
      const card = findWidgetCard(el)
      if (card) suggestionTargets.add(card)
    })
  }
  reconcileCategory('profileSuggestions', suggestionTargets)

  // 5. Floating Messaging Dock (covers Ember overlays + obfuscated fixed React docks)
  const msgTargets = new Set<HTMLElement>()
  if (state.linkedin.nukeMessagingOverlay) {
    document
      .querySelectorAll<HTMLElement>(
        '#msg-overlay, aside.msg-overlay-container, .msg-overlay-container, .msg-overlay-list-bubble, .msg-overlay-conversation-bubble, aside[aria-label*="Messaging" i], [id*="msg-overlay"], [class*="msg-overlay"], [data-test-id*="msg-overlay"], [data-testid*="msg-overlay"], [data-view-name="messaging-overlay"]',
      )
      .forEach((el) => {
        if (!containsProtectedRegion(el)) {
          msgTargets.add(el)
        }
      })

    document
      .querySelectorAll<HTMLElement>(
        '[aria-label*="messaging" i], [aria-label*="compose message" i], [aria-label*="new message" i], a[href^="/messaging"]',
      )
      .forEach((anchor) => {
        const dock = findFixedMessagingDock(anchor)
        if (dock) msgTargets.add(dock)
      })

    document.querySelectorAll<HTMLElement>('h2, h3, span, p, button').forEach((el) => {
      if (el.closest('header, nav, main, [role="main"]')) return
      const text = normalizeText(el.textContent || '')
      if (!text || text.length > 24 || !MESSAGING_DOCK_TEXT_RE.test(text)) return
      const dock = findFixedMessagingDock(el)
      if (dock) msgTargets.add(dock)
    })
  }
  reconcileCategory('messagingOverlay', msgTargets)
}

function scheduleScan(): void {
  if (frame !== null) return
  frame = requestAnimationFrame(() => {
    frame = null
    if (currentState) scan(currentState)
  })
}

export function disconnectLinkedInDomObserver(): void {
  observer?.disconnect()
  observer = null
  if (frame !== null) {
    cancelAnimationFrame(frame)
    frame = null
  }
}

export function syncLinkedInDom(state: FeedFreeState): void {
  currentState = state
  const needsObserver =
    state.globalEnabled &&
    (state.linkedin.nukePromoted ||
      state.linkedin.nukeNews ||
      state.linkedin.nukeSidebarRecs ||
      state.linkedin.nukeProfileSuggestions ||
      state.linkedin.nukeMessagingOverlay)

  scan(state)

  if (!needsObserver) {
    disconnectLinkedInDomObserver()
    return
  }

  if (observer) return
  observer = new MutationObserver(scheduleScan)
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  })
}
