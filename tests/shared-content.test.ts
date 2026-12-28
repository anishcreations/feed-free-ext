// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { createDefaultState, STORAGE_KEY } from '../src/config/defaults'
import { updateStyles, removeAntiflicker, unmountAll } from '../src/content/shared/injector'
import { DOMPatron } from '../src/content/shared/patron'
import { createPlatformRuntime } from '../src/content/shared/runtime'
import {
  canRedirectSafely,
  isUserTyping,
  resetRedirectGuard,
  showFeedFreeToast,
} from '../src/content/shared/utils'
import { createChromeStorage } from './helpers/chrome'

let patron: DOMPatron | undefined
afterEach(() => {
  patron?.disconnect()
  patron = undefined
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  history.replaceState(null, '', '/')
  resetRedirectGuard()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('updates one stylesheet, includes fallbacks, and restores content when rules are removed', () => {
  document.body.innerHTML = '<div class="primary">A</div><div class="fallback">B</div>'
  const rules = [{ name: 'sample', selectors: [{ selector: '.primary', fallbacks: ['.fallback'], property: 'display', value: 'none' }] }]
  expect(updateStyles(rules)).toBe(true)
  expect(getComputedStyle(document.querySelector('.primary')!).display).toBe('none')
  expect(getComputedStyle(document.querySelector('.fallback')!).display).toBe('none')
  expect(updateStyles(rules)).toBe(false)
  expect(document.querySelectorAll('#feed-free-style')).toHaveLength(1)
  expect(updateStyles([])).toBe(true)
  expect(getComputedStyle(document.querySelector('.primary')!).display).not.toBe('none')
  const bootstrap = document.createElement('style')
  bootstrap.id = 'ff-antiflicker'
  document.head.append(bootstrap)
  updateStyles(rules)
  removeAntiflicker()
  expect(document.getElementById('ff-antiflicker')).toBeNull()
  expect(document.getElementById('feed-free-style')).not.toBeNull()
  unmountAll()
  expect(document.getElementById('feed-free-style')).toBeNull()
})

it('detects changed URLs on DOM mutations, popstate, and hashchange, and stops on disconnect', async () => {
  const navigate = vi.fn(() => updateStyles([{ name: 'test', selectors: [{ selector: '.feed', fallbacks: [], property: 'display', value: 'none' }] }]))
  patron = new DOMPatron(navigate)
  patron.start()
  patron.start()
  history.pushState(null, '', '/explore/')
  document.body.append(document.createElement('main'))
  await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1))
  document.body.append(document.createElement('div'))
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(navigate).toHaveBeenCalledTimes(1)

  // Responds to popstate without needing a DOM mutation
  history.pushState(null, '', '/explore/search/')
  window.dispatchEvent(new PopStateEvent('popstate'))
  expect(navigate).toHaveBeenCalledTimes(2)

  // Responds to hashchange
  history.pushState(null, '', '/explore/search/#top')
  window.dispatchEvent(new Event('hashchange'))
  expect(navigate).toHaveBeenCalledTimes(3)

  patron.disconnect()
  history.pushState(null, '', '/')
  window.dispatchEvent(new PopStateEvent('popstate'))
  document.body.append(document.createElement('div'))
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(navigate).toHaveBeenCalledTimes(3)
})

it('detects typing across inputs, textareas, contenteditable, and role="textbox"', () => {
  document.body.innerHTML = `
    <input id="inp" />
    <textarea id="ta"></textarea>
    <div id="ce" contenteditable="true" tabindex="0"></div>
    <div id="tb" role="textbox" tabindex="0"></div>
    <button id="btn">Click</button>
  `
  ;(document.getElementById('inp') as HTMLElement).focus()
  expect(isUserTyping()).toBe(true)

  ;(document.getElementById('ta') as HTMLElement).focus()
  expect(isUserTyping()).toBe(true)

  ;(document.getElementById('ce') as HTMLElement).focus()
  expect(isUserTyping()).toBe(true)

  ;(document.getElementById('tb') as HTMLElement).focus()
  expect(isUserTyping()).toBe(true)

  ;(document.getElementById('btn') as HTMLElement).focus()
  expect(isUserTyping()).toBe(false)
})

it('replaces existing toast cleanly and removes it after timeout', () => {
  vi.useFakeTimers()
  showFeedFreeToast('First toast')
  showFeedFreeToast('Second toast')

  const toasts = document.querySelectorAll('#ff-status-toast')
  expect(toasts).toHaveLength(1)
  expect(toasts[0].textContent).toBe('Second toast')

  vi.advanceTimersByTime(2500)
  expect(document.getElementById('ff-status-toast')).toBeNull()
})

it('throttles rapid redirects via canRedirectSafely and allows again after window expires', () => {
  expect(canRedirectSafely('test-loop', 2, 3000, 1000)).toBe(true)
  expect(canRedirectSafely('test-loop', 2, 3000, 1500)).toBe(true)
  expect(canRedirectSafely('test-loop', 2, 3000, 2000)).toBe(false)
  // After window expires, redirects are allowed again
  expect(canRedirectSafely('test-loop', 2, 3000, 5000)).toBe(true)
})

it('createPlatformRuntime queues messages during init, toggles grayscale on G, and cleans up on destroy', async () => {
  const api = createChromeStorage({ [STORAGE_KEY]: createDefaultState() })
  const msgListeners = new Set<(msg: unknown, sender: unknown, sendResponse: (r?: unknown) => void) => void>()
  vi.stubGlobal('chrome', {
    ...api,
    runtime: {
      onMessage: {
        addListener: vi.fn((fn) => msgListeners.add(fn)),
        removeListener: vi.fn((fn) => msgListeners.delete(fn)),
      },
    },
  })

  const onApply = vi.fn()
  const stopMount = vi.fn()
  const runtime = createPlatformRuntime({
    label: 'TestPlatform',
    getRules: () => [],
    getGrayMode: (s) => s.x.grayMode,
    setGrayMode: (s, v) => { s.x.grayMode = v },
    onApply,
    onMount: () => stopMount,
  })

  await runtime.start()
  expect(onApply).toHaveBeenCalledTimes(1)

  // Press G to toggle grayscale
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }))
  await vi.waitFor(() => {
    expect((api.read(STORAGE_KEY) as ReturnType<typeof createDefaultState>).x.grayMode).toBe(true)
  })

  // Pressing G while typing inside an input does NOT toggle grayscale
  const input = document.createElement('input')
  document.body.appendChild(input)
  input.focus()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }))
  await new Promise((r) => setTimeout(r, 10))
  expect((api.read(STORAGE_KEY) as ReturnType<typeof createDefaultState>).x.grayMode).toBe(true)

  runtime.destroy()
  expect(stopMount).toHaveBeenCalledTimes(1)
  expect(msgListeners.size).toBe(0)
})
