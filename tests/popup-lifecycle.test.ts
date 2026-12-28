import { afterEach, expect, it, vi } from 'vitest'
import { siteFromUrl } from '../src/popup/site'
import { useStore } from '../src/popup/store'
import { createDefaultState, STORAGE_KEY } from '../src/config/defaults'

afterEach(() => {
  vi.unstubAllGlobals()
  useStore.setState({ state: createDefaultState(), loaded: false })
})

it.each([
  ['https://www.youtube.com/watch?v=1', 'youtube'],
  ['https://youtube.com/', 'youtube'],
  ['https://www.instagram.com/direct/', 'instagram'],
  ['https://instagram.com/', 'instagram'],
  ['https://x.com/home', 'x'],
  ['https://www.x.com/explore', 'x'],
  ['https://twitter.com/user', 'x'],
  ['https://www.linkedin.com/feed/', 'linkedin'],
  ['https://linkedin.com/jobs/', 'linkedin'],
  ['https://www.reddit.com/r/popular/', 'reddit'],
  ['https://old.reddit.com/r/typescript/', 'reddit'],
  ['https://sh.reddit.com/', 'reddit'],
  ['https://example.com/?next=https://youtube.com', 'other'],
  ['https://youtube.com.example.com/', 'other'],
  ['https://notinstagram.com/', 'other'],
  ['https://instagram.com@example.com/', 'other'],
  ['file://youtube.com/video', 'other'],
  ['', 'other'],
])('detects the platform for %s', (url, expected) => {
  expect(siteFromUrl(url)).toBe(expected)
})

it('cleans up initialization listeners and ignores an earlier mount resolving late', async () => {
  const resolvers: Array<(value: unknown) => void> = []
  const listeners = new Set<(...args: any[]) => void>()
  vi.stubGlobal('chrome', { storage: {
    local: {
      get: vi.fn(() => new Promise(resolve => resolvers.push(resolve))),
      set: vi.fn(async () => {}),
    },
    onChanged: {
      addListener: vi.fn(listener => listeners.add(listener)),
      removeListener: vi.fn(listener => listeners.delete(listener)),
    },
  } })
  const stopFirst = useStore.getState().init()
  expect(listeners.size).toBe(1)
  stopFirst()
  expect(listeners.size).toBe(0)
  const stopSecond = useStore.getState().init()
  const current = createDefaultState()
  current.globalEnabled = false
  resolvers[1]({ [STORAGE_KEY]: current })
  await vi.waitFor(() => expect(useStore.getState().loaded).toBe(true))
  resolvers[0]({ [STORAGE_KEY]: createDefaultState() })
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(useStore.getState().state.globalEnabled).toBe(false)
  const updated = { ...current, globalEnabled: true }
  for (const listener of listeners) listener({ [STORAGE_KEY]: { newValue: updated } }, 'local')
  expect(useStore.getState().state.globalEnabled).toBe(true)
  stopSecond()
  expect(listeners.size).toBe(0)
})

it('preserves both toggles on rapid concurrent store updates without stale-write clobbering', async () => {
  let resolveFirst: (() => void) | null = null
  const stored: Record<string, unknown> = { [STORAGE_KEY]: createDefaultState() }
  let callCount = 0

  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: vi.fn(async (key: string) => ({ [key]: structuredClone(stored[key]) })),
        set: vi.fn(async (values: Record<string, unknown>) => {
          callCount++
          if (callCount === 1) {
            await new Promise<void>((r) => { resolveFirst = r })
          }
          Object.assign(stored, structuredClone(values))
        }),
      },
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
    },
    tabs: { query: vi.fn(async () => []), sendMessage: vi.fn(async () => {}) },
  })

  useStore.setState({ state: createDefaultState(), loaded: true })

  const p1 = useStore.getState().setYouTube({ nukeHomeFeed: true })
  const p2 = useStore.getState().setYouTube({ nukeShorts: true })
  await vi.waitFor(() => expect(resolveFirst).not.toBeNull())
  resolveFirst!()
  await Promise.all([p1, p2])

  expect(useStore.getState().state.youtube).toMatchObject({
    nukeHomeFeed: true,
    nukeShorts: true,
  })
  expect(stored[STORAGE_KEY]).toMatchObject({
    youtube: { nukeHomeFeed: true, nukeShorts: true },
  })
})

it('resets only the targeted platform in resetAll', async () => {
  const initial = createDefaultState()
  initial.youtube.nukeComments = true
  initial.instagram.nukeReels = true
  initial.x.nukeGrok = true
  initial.linkedin.nukeNews = true
  initial.reddit.nukeGames = true
  const stored: Record<string, unknown> = { [STORAGE_KEY]: structuredClone(initial) }

  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: vi.fn(async (key: string) => ({ [key]: structuredClone(stored[key]) })),
        set: vi.fn(async (values: Record<string, unknown>) => Object.assign(stored, structuredClone(values))),
      },
      onChanged: { addListener: vi.fn(), removeListener: vi.fn() },
    },
    tabs: { query: vi.fn(async () => []), sendMessage: vi.fn(async () => {}) },
  })

  useStore.setState({ state: initial, loaded: true })
  await useStore.getState().resetAll('reddit')

  expect(useStore.getState().state.reddit.nukeGames).toBe(false)
  expect(useStore.getState().state.youtube.nukeComments).toBe(true)
  expect(useStore.getState().state.instagram.nukeReels).toBe(true)
  expect(useStore.getState().state.x.nukeGrok).toBe(true)
  expect(useStore.getState().state.linkedin.nukeNews).toBe(true)
})
