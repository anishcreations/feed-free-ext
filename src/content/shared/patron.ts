// Watches for SPA navigations using MutationObserver plus popstate/hashchange.
// Strict URL comparison avoids infinite loops when our injector edits <style> tags.
export class DOMPatron {
  private lastUrl: string
  private onNav: (() => void) | null = null
  private observer: MutationObserver | null = null
  private started = false
  private readonly checkUrl = (): void => {
    if (location.href !== this.lastUrl) {
      this.lastUrl = location.href
      this.onNav?.()
    }
  }

  constructor(onNav?: () => void) {
    this.lastUrl = location.href
    this.onNav = onNav ?? null
  }

  // Begin watching for URL changes via DOM mutations and history navigation events
  start(): void {
    if (this.started) return
    this.started = true
    this.observer = new MutationObserver(this.checkUrl)
    this.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    })
    window.addEventListener('popstate', this.checkUrl)
    window.addEventListener('hashchange', this.checkUrl)
  }

  disconnect(): void {
    if (!this.started) return
    this.started = false
    if (this.observer) {
      this.observer.disconnect()
      this.observer = null
    }
    window.removeEventListener('popstate', this.checkUrl)
    window.removeEventListener('hashchange', this.checkUrl)
  }
}
