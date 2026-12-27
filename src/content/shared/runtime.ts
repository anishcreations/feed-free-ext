import { loadState, saveState, onStateChanged, pollState } from '../../utils/storage'
import { updateStyles, removeAntiflicker } from './injector'
import { DOMPatron } from './patron'
import { isUserTyping, showFeedFreeToast, setupStateMessageListener } from './utils'
import type { FeedFreeState, SelectorRule } from '../../types'

export interface PlatformRuntimeConfig {
  label: string
  getRules: (state: FeedFreeState) => Array<{ name: string; selectors: SelectorRule[] }>
  getGrayMode: (state: FeedFreeState) => boolean
  setGrayMode: (state: FeedFreeState, value: boolean) => void
  onApply?: (state: FeedFreeState) => void
  onNavigate?: () => void
  onMount?: (getState: () => FeedFreeState | null) => (() => void) | void
  heartbeatMs?: number
}

export interface PlatformRuntimeHandle {
  start: () => Promise<void>
  destroy: () => void
}

export function createPlatformRuntime(config: PlatformRuntimeConfig): PlatformRuntimeHandle {
  const log = console.log.bind(console, `[FeedFree:${config.label}]`)
  const err = console.error.bind(console, `[FeedFree:${config.label}]`)

  let patrol: DOMPatron | null = null
  let currentState: FeedFreeState | null = null
  let initialized = false
  let destroyed = false
  let pendingState: FeedFreeState | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  let stopMessages: (() => void) | null = null
  let stopStorage: (() => void) | null = null
  let stopPolling: (() => void) | null = null
  let stopMount: (() => void) | null = null

  const apply = (state: FeedFreeState): void => {
    currentState = state
    try {
      const rules = config.getRules(state)
      updateStyles(rules)
      removeAntiflicker()
      config.onApply?.(state)
    } catch (e) {
      err('applyRules failed:', e)
    }
  }

  const setupPatron = (): void => {
    if (patrol || destroyed) return
    patrol = new DOMPatron(() => {
      config.onNavigate?.()
      if (currentState) apply(currentState)
    })
    patrol.start()
  }

  const setupHeartbeat = (): void => {
    if (heartbeat || destroyed) return
    heartbeat = setInterval(() => {
      if (!currentState || destroyed) return
      apply(currentState)
    }, config.heartbeatMs ?? 2500)
  }

  const handleStateChange = (state: FeedFreeState): void => {
    if (destroyed) return
    if (!initialized) {
      pendingState = state
      return
    }
    currentState = state
    apply(state)
    setupPatron()
    setupHeartbeat()
  }

  const toggleGrayMode = async (): Promise<void> => {
    try {
      const s = await loadState()
      const nextMode = !config.getGrayMode(s)
      config.setGrayMode(s, nextMode)
      await saveState(s)
      showFeedFreeToast(nextMode ? 'Grayscale Mode: Enabled 🌓' : 'Grayscale Mode: Disabled 🎨')
    } catch (e) {
      err('Failed to toggle grayMode via shortcut:', e)
    }
  }

  const handleKeyboardShortcut = (e: KeyboardEvent): void => {
    if (!currentState || isUserTyping() || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'g' || e.key === 'G') {
      e.preventDefault()
      e.stopPropagation()
      void toggleGrayMode()
    }
  }

  const start = async (): Promise<void> => {
    destroyed = false
    stopMessages = setupStateMessageListener(handleStateChange, (e) => err('onMessage handler failed:', e))

    try {
      const state = await loadState()
      if (destroyed) return
      initialized = true

      if (pendingState) {
        handleStateChange(pendingState)
        pendingState = null
      } else {
        currentState = state
        apply(state)
        setupPatron()
        setupHeartbeat()
      }

      const cleanupMount = config.onMount?.(() => currentState)
      if (typeof cleanupMount === 'function') {
        stopMount = cleanupMount
      }
      document.addEventListener('keydown', handleKeyboardShortcut)
      stopStorage = onStateChanged(handleStateChange)
      stopPolling = pollState(handleStateChange)
      log('Content script initialized')
    } catch (e) {
      err('init failed:', e)
    }
  }

  const destroy = (): void => {
    destroyed = true
    initialized = false
    pendingState = null
    currentState = null
    patrol?.disconnect()
    patrol = null
    if (heartbeat) {
      clearInterval(heartbeat)
      heartbeat = null
    }
    document.removeEventListener('keydown', handleKeyboardShortcut)
    stopMessages?.()
    stopMessages = null
    stopStorage?.()
    stopStorage = null
    stopPolling?.()
    stopPolling = null
    stopMount?.()
    stopMount = null
  }

  return { start, destroy }
}
