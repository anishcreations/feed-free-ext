import { loadState } from '../utils/storage'
import {
  buildAntiflickerCSS,
  detectPlatformFromHostname,
  getEarlyRedirectUrl,
} from './antiflicker-logic'

const AF_STYLE_ID = 'ff-antiflicker'

function injectCSS(css: string): void {
  const existing = document.getElementById(AF_STYLE_ID)
  if (existing) existing.remove()

  const style = document.createElement('style')
  style.id = AF_STYLE_ID
  style.textContent = css
  document.documentElement.appendChild(style)
}

async function init(): Promise<void> {
  const platform = detectPlatformFromHostname(window.location.hostname)
  if (!platform) return

  try {
    const state = await loadState()
    if (!state.globalEnabled) return

    const redirectUrl = getEarlyRedirectUrl(
      state,
      platform,
      window.location.href,
      window.location.pathname,
      window.location.search,
    )
    if (redirectUrl) {
      window.location.replace(redirectUrl)
      return
    }

    const css = buildAntiflickerCSS(state, platform, window.location.pathname, window.location.search)
    if (css) injectCSS(css)
  } catch {
    /* fail silently — main content script takes over */
  }
}

init()
