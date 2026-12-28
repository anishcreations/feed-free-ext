export type Site = 'youtube' | 'instagram' | 'x' | 'linkedin' | 'reddit' | 'other'

export function siteFromUrl(value: string): Site {
  try {
    const { protocol, hostname } = new URL(value)
    if (protocol !== 'https:' && protocol !== 'http:') return 'other'
    const host = hostname.toLowerCase()
    if (host === 'youtube.com' || host === 'www.youtube.com') return 'youtube'
    if (host === 'instagram.com' || host === 'www.instagram.com') return 'instagram'
    if (host === 'x.com' || host === 'www.x.com' || host === 'twitter.com' || host === 'www.twitter.com') return 'x'
    if (host === 'linkedin.com' || host === 'www.linkedin.com') return 'linkedin'
    if (host === 'reddit.com' || host === 'www.reddit.com' || host === 'old.reddit.com' || host === 'sh.reddit.com') return 'reddit'
  } catch {
    // Missing or invalid tab URLs are unsupported.
  }
  return 'other'
}
