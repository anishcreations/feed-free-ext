import type { FeedFreeState } from '../../types'

export function isUserTyping(): boolean {
  const active = document.activeElement
  if (!active) return false
  const tagName = active.tagName.toLowerCase()
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    active.hasAttribute('contenteditable') ||
    active.getAttribute('role') === 'textbox'
  )
}

function isDarkPage(): boolean {
  const html = document.documentElement
  if (html.hasAttribute('dark') || html.getAttribute('system-tracker') === 'dark') {
    return true
  }
  const colorScheme = getComputedStyle(html).colorScheme
  if (colorScheme === 'dark') return true
  if (colorScheme === 'light') return false

  if (!document.body) return true
  const bg = getComputedStyle(document.body).backgroundColor
  if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
  }
  const match = bg.match(/\d+/g)
  if (match && match.length >= 3) {
    const [r, g, b] = match.map(Number)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance < 0.5
  }
  return bg !== 'rgb(255, 255, 255)'
}

let activeFeedFreeToast: HTMLDivElement | null = null
let dismissTimer: ReturnType<typeof setTimeout> | null = null
let removeTimer: ReturnType<typeof setTimeout> | null = null

export function showFeedFreeToast(
  message: string,
  fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
): void {
  if (!document.body) return

  if (dismissTimer) {
    clearTimeout(dismissTimer)
    dismissTimer = null
  }
  if (removeTimer) {
    clearTimeout(removeTimer)
    removeTimer = null
  }
  if (activeFeedFreeToast) {
    activeFeedFreeToast.remove()
    activeFeedFreeToast = null
  }

  const toast = document.createElement('div')
  toast.id = 'ff-status-toast'

  const isDark = isDarkPage()

  Object.assign(toast.style, {
    position: 'fixed',
    bottom: '60px',
    left: '50%',
    transform: 'translateX(-50%) translateY(20px)',
    backgroundColor: isDark ? 'rgba(33, 33, 33, 0.95)' : 'rgba(255, 255, 255, 0.95)',
    color: isDark ? '#ffffff' : '#0f0f0f',
    padding: '10px 18px',
    borderRadius: '24px',
    fontSize: '13px',
    fontWeight: '600',
    fontFamily,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.05)',
    zIndex: '100000',
    opacity: '0',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  })

  toast.textContent = message
  document.body.appendChild(toast)
  activeFeedFreeToast = toast

  requestAnimationFrame(() => {
    toast.style.transform = 'translateX(-50%) translateY(0)'
    toast.style.opacity = '1'
  })

  dismissTimer = setTimeout(() => {
    dismissTimer = null
    toast.style.transform = 'translateX(-50%) translateY(20px)'
    toast.style.opacity = '0'
    removeTimer = setTimeout(() => {
      removeTimer = null
      toast.remove()
      if (activeFeedFreeToast === toast) {
        activeFeedFreeToast = null
      }
    }, 250)
  }, 2000)
}

export function setupStateMessageListener(
  onState: (state: FeedFreeState) => void,
  onError?: (err: unknown) => void,
): () => void {
  const listener = (
    message: unknown,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ): boolean | undefined => {
    try {
      const msg = message as { type: string; state?: FeedFreeState }
      if (msg.type === 'feedfree:state' && msg.state) {
        onState(msg.state)
        sendResponse?.({ ok: true })
      }
    } catch (e) {
      onError?.(e)
    }
    return undefined
  }
  chrome.runtime.onMessage.addListener(listener)
  return () => chrome.runtime.onMessage.removeListener(listener)
}

const REDIRECT_STORAGE_PREFIX = 'ff-redirect-guard:'
const memoryRedirectHistory = new Map<string, number[]>()

function readRedirectTimestamps(key: string): number[] {
  const storageKey = `${REDIRECT_STORAGE_PREFIX}${key}`
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          return parsed.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
        }
      }
    }
  } catch {
    /* sessionStorage unavailable */
  }
  return memoryRedirectHistory.get(key) ?? []
}

function writeRedirectTimestamps(key: string, timestamps: number[]): void {
  memoryRedirectHistory.set(key, timestamps)
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`${REDIRECT_STORAGE_PREFIX}${key}`, JSON.stringify(timestamps))
    }
  } catch {
    /* sessionStorage unavailable */
  }
}

/**
 * Prevents runaway redirect loops (e.g. logged-out bounces on /user/me/ or /in/me/)
 * by allowing at most `maxRedirects` redirects per `windowMs`.
 */
export function canRedirectSafely(
  key: string,
  maxRedirects = 3,
  windowMs = 3000,
  now = Date.now(),
): boolean {
  const recent = readRedirectTimestamps(key).filter((ts) => now - ts < windowMs)
  if (recent.length >= maxRedirects) {
    writeRedirectTimestamps(key, recent)
    return false
  }
  recent.push(now)
  writeRedirectTimestamps(key, recent)
  return true
}

export function resetRedirectGuard(key?: string): void {
  if (key) {
    memoryRedirectHistory.delete(key)
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(`${REDIRECT_STORAGE_PREFIX}${key}`)
      }
    } catch {
      /* ignore */
    }
    return
  }
  for (const k of Array.from(memoryRedirectHistory.keys())) {
    resetRedirectGuard(k)
  }
}
