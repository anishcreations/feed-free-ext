import type { CSSProperties } from 'react'
import { useStore } from '../store'
import { Row } from './Row'
import { Toggle } from './Toggle'

export function LinkedInPanel() {
  const state = useStore((s) => s.state)
  const setLinkedIn = useStore((s) => s.setLinkedIn)
  const disabled = !state.globalEnabled
  const activeColor = 'var(--linkedin)'

  const redirectOn = state.linkedin.nukeHomeFeed
  const redirectTarget = state.linkedin.homeRedirectTarget || 'jobs'

  return (
    <div className="flex flex-col" style={{ '--panel-accent': activeColor } as CSSProperties}>
      <div
        onClick={() => !disabled && setLinkedIn({ nukeHomeFeed: !redirectOn })}
        style={{ borderBottom: '1px solid var(--border)' }}
        className={`row-item row-combo${disabled ? ' cursor-not-allowed disabled' : ' cursor-pointer'}`}
      >
        <div className="row-copy">
          <span
            className="row-label"
            style={{ color: redirectOn && !disabled ? 'var(--text)' : 'var(--label-off)' }}
          >
            Redirect Home
          </span>
          <span className="row-hint" style={{ color: 'var(--muted)' }}>
            {redirectOn && redirectTarget === 'blank'
              ? 'Hide feed in place while keeping search'
              : 'Automatically redirect away from Home feed'}
          </span>
        </div>
        <div
          onClick={(e) => e.stopPropagation()}
          className="shrink-0 flex items-center gap-2"
        >
          {redirectOn && (
            <select
              disabled={disabled}
              value={redirectTarget}
              onChange={(event) => {
                const val = event.currentTarget.value as 'jobs' | 'messaging' | 'profile' | 'network' | 'blank'
                setLinkedIn({
                  nukeHomeFeed: true,
                  homeRedirectTarget: val,
                })
              }}
              aria-label="Redirect destination"
              className="inline-destination-select"
            >
              <option value="jobs">Jobs</option>
              <option value="messaging">Messaging</option>
              <option value="profile">Profile</option>
              <option value="network">My Network</option>
              <option value="blank">Hide Only</option>
            </select>
          )}
          <Toggle
            label="Redirect Home"
            checked={redirectOn}
            disabled={disabled}
            activeColor={activeColor}
            onChange={(v) => setLinkedIn({ nukeHomeFeed: v })}
          />
        </div>
      </div>

      <Row
        label="Hide Promoted & Suggested"
        hint="Remove Promoted ads and Suggested posts from your feed"
        checked={state.linkedin.nukePromoted}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukePromoted: v })}
      />
      <Row
        label="Hide News & Puzzles"
        hint="Remove LinkedIn News and Today's puzzles modules"
        checked={state.linkedin.nukeNews}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeNews: v })}
      />
      <Row
        label="Hide Right Sidebar & Ads"
        hint="Remove right-rail suggestions and ad banners"
        checked={state.linkedin.nukeSidebarRecs}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeSidebarRecs: v })}
      />
      <Row
        label="Hide Profile Suggestions"
        hint="Remove People you may know, More profiles for you & People also viewed"
        checked={state.linkedin.nukeProfileSuggestions}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeProfileSuggestions: v })}
      />
      <Row
        label="Hide Floating Messaging Dock"
        hint="Hide the bottom-right messaging bar (full inbox stays open)"
        checked={state.linkedin.nukeMessagingOverlay}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeMessagingOverlay: v })}
      />
      <Row
        label="Hide Notifications"
        hint="Remove Notifications tab from the top navigation"
        checked={state.linkedin.nukeNotifications}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeNotifications: v })}
      />
      <Row
        label="Hide Reaction Counts"
        hint="Hide like, reaction, and comment counts on posts"
        checked={state.linkedin.nukeMetrics}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setLinkedIn({ nukeMetrics: v })}
      />
      <Row
        label="Grayscale Mode"
        hint="Turn LinkedIn completely black & white (Press 'G' to toggle)"
        checked={state.linkedin.grayMode}
        disabled={false}
        activeColor={activeColor}
        isLast
        onChange={(v) => setLinkedIn({ grayMode: v })}
      />
      <div style={{ height: '24px' }} />
    </div>
  )
}
