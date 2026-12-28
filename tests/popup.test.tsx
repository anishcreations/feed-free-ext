// @vitest-environment jsdom
import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDefaultState, STORAGE_KEY } from '../src/config/defaults'
import { InstagramPanel } from '../src/popup/components/InstagramPanel'
import { YouTubePanel } from '../src/popup/components/YouTubePanel'
import { XPanel } from '../src/popup/components/XPanel'
import { LinkedInPanel } from '../src/popup/components/LinkedInPanel'
import { RedditPanel } from '../src/popup/components/RedditPanel'
import { useStore } from '../src/popup/store'
import { createChromeStorage } from './helpers/chrome'

let api: ReturnType<typeof createChromeStorage>
beforeEach(() => {
  api = createChromeStorage({ [STORAGE_KEY]: createDefaultState() })
  vi.stubGlobal('chrome', api)
  useStore.setState({ state: createDefaultState(), loaded: false })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

it('toggles Explore and its child through real React subscriptions, saves, and broadcasts', async () => {
  const user = userEvent.setup()
  const view = render(<InstagramPanel />)
  expect(screen.queryByRole('switch', { name: 'Allow Search' })).toBeNull()
  await user.click(screen.getByRole('switch', { name: 'Hide Explore' }))
  const child = await screen.findByRole('switch', { name: 'Allow Search' })
  expect(child.getAttribute('aria-checked')).toBe('false')
  await user.click(child)
  await waitFor(() => expect(child.getAttribute('aria-checked')).toBe('true'))
  expect(api.read(STORAGE_KEY)).toMatchObject({ instagram: { nukeExplore: true, allowExploreSearch: true } })
  await waitFor(() => expect(api.tabs.sendMessage).toHaveBeenLastCalledWith(7, {
    type: 'feedfree:state', state: expect.objectContaining({ instagram: expect.objectContaining({ allowExploreSearch: true }) }),
  }))
  await user.click(screen.getByRole('switch', { name: 'Hide Explore' }))
  await waitFor(() => expect(screen.queryByRole('switch', { name: 'Allow Search' })).toBeNull())
  await user.click(screen.getByRole('switch', { name: 'Hide Explore' }))
  expect((await screen.findByRole('switch', { name: 'Allow Search' })).getAttribute('aria-checked')).toBe('true')
  // A fresh store initialization reads persisted settings rather than retaining the render's state.
  view.unmount()
  useStore.setState({ state: createDefaultState(), loaded: false })
  const stop = useStore.getState().init()
  await waitFor(() => expect(useStore.getState().loaded).toBe(true))
  render(<InstagramPanel />)
  expect(screen.getByRole('switch', { name: 'Allow Search' }).getAttribute('aria-checked')).toBe('true')
  stop()
})

it('allows choosing the home redirect destination directly and disables blocked options', async () => {
  const user = userEvent.setup()
  render(<InstagramPanel />)
  expect(screen.queryByRole('combobox', { name: 'Redirect destination' })).toBeNull()
  await user.click(screen.getByRole('switch', { name: 'Redirect Home' }))
  const select = await screen.findByRole('combobox', { name: 'Redirect destination' }) as HTMLSelectElement
  expect(select).not.toBeNull()
  await user.selectOptions(select, 'saved')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ instagram: { homeRedirectTarget: 'saved' } }))
  await user.selectOptions(select, 'profile')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ instagram: { homeRedirectTarget: 'profile' } }))
  await user.selectOptions(select, 'following')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ instagram: { homeRedirectTarget: 'following', forceChronological: true } }))
  await user.click(screen.getByRole('switch', { name: 'Hide DMs' }))
  const dmsOption = select.querySelector('option[value="dms"]') as HTMLOptionElement
  expect(dmsOption.disabled).toBe(true)
  await act(async () => { await useStore.getState().setGlobal(false) })
  expect(select.disabled).toBe(true)
})

it('restores defaults in a mounted popup after the storage key is cleared', async () => {
  const initial = createDefaultState()
  initial.instagram.nukeExplore = true
  await api.storage.local.set({ [STORAGE_KEY]: initial })
  const stop = useStore.getState().init()
  await waitFor(() => expect(useStore.getState().loaded).toBe(true))
  render(<InstagramPanel />)
  expect(screen.queryByRole('switch', { name: 'Allow Search' })).not.toBeNull()
  await act(async () => { await api.storage.local.clear() })
  expect(screen.queryByRole('switch', { name: 'Allow Search' })).toBeNull()
  expect(screen.getByRole('switch', { name: 'Hide Explore' }).getAttribute('aria-checked')).toBe('false')
  stop()
})

it.each([false, true])('Hide DMs forces the floating child on, then restores its saved choice (%s)', async (preference) => {
  const user = userEvent.setup()
  render(<InstagramPanel />)
  const child = screen.getByRole('switch', { name: 'Hide Floating Messages' }) as HTMLButtonElement
  expect(child.disabled).toBe(false)
  expect(child.getAttribute('aria-checked')).toBe('false')
  if (preference) await user.click(child)
  await user.click(screen.getByRole('switch', { name: 'Hide DMs', exact: true }))
  await waitFor(() => expect(child.disabled).toBe(true))
  expect(child.getAttribute('aria-checked')).toBe('true')
  await user.click(child)
  expect(api.read(STORAGE_KEY)).toMatchObject({ instagram: { blockDMs: true, hideFloatingDMs: preference } })
  await user.click(screen.getByRole('switch', { name: 'Hide DMs', exact: true }))
  await waitFor(() => expect(child.disabled).toBe(false))
  expect(child.getAttribute('aria-checked')).toBe(String(preference))
  await act(async () => { await useStore.getState().setGlobal(false) })
  expect(child.disabled).toBe(true)
  expect(child.getAttribute('aria-checked')).toBe(String(preference))
})

it('toggles YouTube Redirect Home and changes Clean Player size presets', async () => {
  const user = userEvent.setup()
  render(<YouTubePanel />)

  const redirectSwitch = screen.getByRole('switch', { name: 'Redirect Home' })
  expect(redirectSwitch.getAttribute('aria-checked')).toBe('false')

  await user.click(redirectSwitch)
  await waitFor(() => expect(redirectSwitch.getAttribute('aria-checked')).toBe('true'))
  expect(api.read(STORAGE_KEY)).toMatchObject({ youtube: { redirectHomeToSubscriptions: true } })

  // Clean Player controls
  const cleanPlayerSwitch = screen.getByRole('switch', { name: 'Clean Player' })
  expect(screen.queryByRole('button', { name: 'Wide' })).toBeNull()

  await user.click(cleanPlayerSwitch)
  const wideBtn = await screen.findByRole('button', { name: 'Wide' })
  expect(wideBtn).not.toBeNull()

  await user.click(wideBtn)
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ youtube: { cleanPlayerSize: 'wide' } }))

  const customBtn = screen.getByRole('button', { name: 'Custom' })
  await user.click(customBtn)
  const customInput = await screen.findByLabelText('Max width (px)') as HTMLInputElement
  expect(customInput).not.toBeNull()

  fireEvent.change(customInput, { target: { value: '1800' } })
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ youtube: { cleanPlayerSize: 'custom', cleanPlayerCustomWidth: 1800 } }))

  // Clamps out-of-range custom width on blur
  fireEvent.change(customInput, { target: { value: '200' } })
  fireEvent.blur(customInput)
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ youtube: { cleanPlayerCustomWidth: 600 } }))
})

it('shows Saved in Instagram Redirect Home hint when conflictRedirectTarget is saved and DMs are blocked', async () => {
  const initial = createDefaultState()
  initial.instagram.nukeMainFeed = true
  initial.instagram.homeRedirectTarget = 'dms'
  initial.instagram.conflictRedirectTarget = 'saved'
  initial.instagram.blockDMs = true
  await api.storage.local.set({ [STORAGE_KEY]: initial })
  const stop = useStore.getState().init()
  await waitFor(() => expect(useStore.getState().loaded).toBe(true))

  render(<InstagramPanel />)
  expect(screen.getByText('DMs blocked; will use Saved')).not.toBeNull()
  stop()
})

it('toggles X, LinkedIn, and Reddit settings and persists them to storage', async () => {
  const user = userEvent.setup()

  const xView = render(<XPanel />)
  await user.click(screen.getByRole('switch', { name: 'Redirect Home' }))
  const xSelect = await screen.findByRole('combobox', { name: 'Redirect destination' }) as HTMLSelectElement
  expect(xSelect.value).toBe('profile')
  await user.selectOptions(xSelect, 'bookmarks')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ x: { nukeHomeFeed: true, homeRedirectTarget: 'bookmarks' } }))
  await user.click(screen.getByRole('switch', { name: 'Hide Messages' }))
  const msgOption = xSelect.querySelector('option[value="messages"]') as HTMLOptionElement
  expect(msgOption.disabled).toBe(true)
  xView.unmount()

  const liView = render(<LinkedInPanel />)
  await user.click(screen.getByRole('switch', { name: 'Redirect Home' }))
  const liSelect = await screen.findByRole('combobox', { name: 'Redirect destination' }) as HTMLSelectElement
  expect(liSelect.value).toBe('jobs')
  await user.selectOptions(liSelect, 'profile')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ linkedin: { nukeHomeFeed: true, homeRedirectTarget: 'profile' } }))
  await user.click(screen.getByRole('switch', { name: 'Hide Promoted & Suggested' }))
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ linkedin: { nukePromoted: true } }))
  await user.click(screen.getByRole('switch', { name: 'Hide News & Puzzles' }))
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ linkedin: { nukeNews: true } }))
  await user.click(screen.getByRole('switch', { name: 'Hide Profile Suggestions' }))
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ linkedin: { nukeProfileSuggestions: true } }))
  liView.unmount()

  const redditView = render(<RedditPanel />)
  await user.click(screen.getByRole('switch', { name: 'Redirect Home' }))
  const redditSelect = await screen.findByRole('combobox', { name: 'Redirect destination' }) as HTMLSelectElement
  expect(redditSelect.value).toBe('following')
  await user.selectOptions(redditSelect, 'profile')
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ reddit: { nukeHomeFeed: true, homeRedirectTarget: 'profile' } }))
  await user.click(screen.getByRole('switch', { name: 'Hide Popular & Explore' }))
  await waitFor(() => expect(api.read(STORAGE_KEY)).toMatchObject({ reddit: { nukePopularAndAll: true } }))
  redditView.unmount()
})

