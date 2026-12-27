import { create } from 'zustand'
import type {
  FeedFreeState,
  YouTubeState,
  InstagramState,
  XState,
  LinkedInState,
  RedditState,
  Platform,
} from '../types'
import { loadState, saveState, onStateChanged } from '../utils/storage'
import {
  createDefaultState,
  DEFAULT_YOUTUBE,
  DEFAULT_INSTAGRAM,
  DEFAULT_X,
  DEFAULT_LINKEDIN,
  DEFAULT_REDDIT,
} from '../config/defaults'

interface StoreState {
  state: FeedFreeState
  loaded: boolean
  init: () => () => void
  setGlobal: (enabled: boolean) => Promise<void>
  setYouTube: (partial: Partial<YouTubeState>) => Promise<void>
  setInstagram: (partial: Partial<InstagramState>) => Promise<void>
  setX: (partial: Partial<XState>) => Promise<void>
  setLinkedIn: (partial: Partial<LinkedInState>) => Promise<void>
  setReddit: (partial: Partial<RedditState>) => Promise<void>
  resetAll: (site?: Platform) => Promise<void>
}

// Serialize storage writes so rapid consecutive toggles never race or clobber
// earlier updates before chrome.storage.local.set finishes.
let writeQueue: Promise<void> = Promise.resolve()

async function broadcast(state: FeedFreeState): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({
      url: [
        '*://www.youtube.com/*',
        '*://youtube.com/*',
        '*://www.instagram.com/*',
        '*://instagram.com/*',
        '*://x.com/*',
        '*://www.x.com/*',
        '*://twitter.com/*',
        '*://www.twitter.com/*',
        '*://www.linkedin.com/*',
        '*://linkedin.com/*',
        '*://www.reddit.com/*',
        '*://reddit.com/*',
        '*://old.reddit.com/*',
        '*://sh.reddit.com/*',
      ],
    })
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'feedfree:state', state }).catch(() => {
          /* tab not ready — storage poll will pick it up */
        })
      }
    }
  } catch {
    /* host permissions not granted */
  }
}

function enqueueMutation(
  set: (partial: Partial<StoreState>) => void,
  get: () => StoreState,
  updater: (current: FeedFreeState) => FeedFreeState,
): Promise<void> {
  const next = updater(get().state)
  set({ state: next })

  const task = writeQueue.then(async () => {
    try {
      await saveState(next)
      await broadcast(next)
    } catch {
      // Re-sync with persisted storage if a write failed.
      try {
        const persisted = await loadState()
        set({ state: persisted })
      } catch {
        /* ignore */
      }
    }
  })

  writeQueue = task.catch(() => {})
  return task
}

export const useStore = create<StoreState>((set, get) => ({
  state: createDefaultState(),
  loaded: false,

  init: () => {
    let active = true
    let receivedUpdate = false
    const unsubscribe = onStateChanged((state) => {
      receivedUpdate = true
      if (active) set({ state, loaded: true })
    })
    void loadState().then((state) => {
      if (active && !receivedUpdate) set({ state, loaded: true })
    })
    return () => {
      active = false
      unsubscribe()
    }
  },

  setGlobal: (enabled) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      globalEnabled: enabled,
    })),

  setYouTube: (partial) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      youtube: { ...current.youtube, ...partial },
    })),

  setInstagram: (partial) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      instagram: { ...current.instagram, ...partial },
    })),

  setX: (partial) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      x: { ...current.x, ...partial },
    })),

  setLinkedIn: (partial) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      linkedin: { ...current.linkedin, ...partial },
    })),

  setReddit: (partial) =>
    enqueueMutation(set, get, (current) => ({
      ...current,
      reddit: { ...current.reddit, ...partial },
    })),

  resetAll: (site) =>
    enqueueMutation(set, get, (current) => {
      if (site === 'youtube') {
        return {
          ...current,
          youtube: {
            ...DEFAULT_YOUTUBE,
            musicOnlyTogglePosition: { ...DEFAULT_YOUTUBE.musicOnlyTogglePosition },
          },
        }
      }
      if (site === 'instagram') {
        return { ...current, instagram: { ...DEFAULT_INSTAGRAM } }
      }
      if (site === 'x') {
        return { ...current, x: { ...DEFAULT_X } }
      }
      if (site === 'linkedin') {
        return { ...current, linkedin: { ...DEFAULT_LINKEDIN } }
      }
      if (site === 'reddit') {
        return { ...current, reddit: { ...DEFAULT_REDDIT } }
      }
      return createDefaultState()
    }),
}))
