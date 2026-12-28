// @vitest-environment jsdom
import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultState, STORAGE_KEY } from '../src/config/defaults'
import PopupApp from '../src/popup/PopupApp'
import { useStore } from '../src/popup/store'
import { createChromeStorage } from './helpers/chrome'

class FakeResizeObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

let api: ReturnType<typeof createChromeStorage>

function stubEnv(activeTabUrl: string, initial?: Record<string, unknown>) {
  api = createChromeStorage(initial ?? { [STORAGE_KEY]: createDefaultState() })
  api.tabs.query = vi.fn(async () => [{ id: 7, url: activeTabUrl }])
  vi.stubGlobal('chrome', api)
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
}

beforeEach(() => {
  useStore.setState({ state: createDefaultState(), loaded: false })
  document.documentElement.removeAttribute('data-theme')
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('PopupApp end-to-end interactions', () => {
  it('shows the Oops! panel with all 5 supported sites and disables Reset on unsupported pages', async () => {
    stubEnv('https://example.com/article')
    render(<PopupApp />)

    expect(await screen.findByText('Oops!')).not.toBeNull()
    for (const label of ['YouTube', 'Instagram', 'X', 'LinkedIn', 'Reddit']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }

    const resetBtn = screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement
    expect(resetBtn.disabled).toBe(true)
  })

  it('auto-detects supported sites, switches platforms manually via picker, and closes picker on Escape', async () => {
    const user = userEvent.setup()
    stubEnv('https://x.com/home')
    render(<PopupApp />)

    // Auto-detected X
    expect(await screen.findByRole('button', { name: 'Reset X' })).not.toBeNull()
    expect(screen.getByRole('switch', { name: 'Hide Grok' })).not.toBeNull()

    // Open platform picker and switch to Reddit
    const scrollContainer = document.querySelector('.settings-scroll') as HTMLDivElement
    scrollContainer.scrollTop = 120
    const summary = screen.getByLabelText(/Choose platform/i)
    await user.click(summary)
    await user.click(screen.getByRole('button', { name: /Reddit/i }))

    expect(await screen.findByRole('button', { name: 'Reset Reddit' })).not.toBeNull()
    expect(scrollContainer.scrollTop).toBe(0)
    expect(screen.getByRole('switch', { name: 'Hide Games & App Posts' })).not.toBeNull()

    // Open picker and close via Escape
    await user.click(screen.getByLabelText(/Choose platform/i))
    const details = summary.closest('details') as HTMLDetailsElement
    expect(details.open).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(details.open).toBe(false)
  })

  it('resets only the active platform without wiping other platforms settings', async () => {
    const user = userEvent.setup()
    const initial = createDefaultState()
    initial.youtube.nukeHomeFeed = true
    initial.x.nukeTrends = true
    initial.reddit.nukeComments = true

    stubEnv('https://www.youtube.com/watch?v=1', { [STORAGE_KEY]: initial })
    render(<PopupApp />)

    const resetBtn = await screen.findByRole('button', { name: 'Reset YouTube' })
    await user.click(resetBtn)

    await waitFor(() => {
      const saved = api.read(STORAGE_KEY) as ReturnType<typeof createDefaultState>
      expect(saved.youtube.nukeHomeFeed).toBe(false)
      expect(saved.x.nukeTrends).toBe(true)
      expect(saved.reddit.nukeComments).toBe(true)
    })
  })

  it('toggles master switch and dark/light theme and persists both', async () => {
    const user = userEvent.setup()
    stubEnv('https://www.linkedin.com/feed/')
    render(<PopupApp />)

    const masterBtn = await screen.findByRole('button', { name: 'Enable Feed Free' })
    expect(masterBtn.getAttribute('aria-pressed')).toBe('true')

    await user.click(masterBtn)
    await waitFor(() => expect(masterBtn.getAttribute('aria-pressed')).toBe('false'))
    expect((api.read(STORAGE_KEY) as ReturnType<typeof createDefaultState>).globalEnabled).toBe(false)

    // Non-independent rows disable, Grayscale stays enabled
    expect((screen.getByRole('switch', { name: 'Hide News & Puzzles' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('switch', { name: 'Grayscale Mode' }) as HTMLButtonElement).disabled).toBe(false)

    // Theme toggle switches dark -> light and saves ff-theme
    const themeBtn = screen.getByRole('button', { name: 'Switch to light mode' })
    await user.click(themeBtn)
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(api.read('ff-theme')).toBe('light')
  })
})
