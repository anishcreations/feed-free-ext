import type { CSSProperties } from 'react'
import { useStore } from '../store'
import { Row } from './Row'
import { Toggle } from './Toggle'

export function XPanel() {
  const state = useStore((s) => s.state)
  const setX = useStore((s) => s.setX)
  const disabled = !state.globalEnabled
  const activeColor = 'var(--x)'

  const redirectOn = state.x.nukeHomeFeed || state.x.forceFollowingTab
  const blockMessages = state.x.blockMessages
  const redirectTarget =
    state.x.forceFollowingTab && !state.x.nukeHomeFeed
      ? 'following'
      : state.x.homeRedirectTarget || 'profile'

  return (
    <div className="flex flex-col" style={{ '--panel-accent': activeColor } as CSSProperties}>
      <div
        onClick={() =>
          !disabled &&
          setX({
            nukeHomeFeed: !redirectOn,
            forceFollowingTab: !redirectOn && redirectTarget === 'following',
          })
        }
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
            {redirectOn && blockMessages && redirectTarget === 'messages'
              ? 'Messages blocked; will use Profile'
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
                const val = event.currentTarget.value as 'profile' | 'following' | 'bookmarks' | 'messages'
                setX({
                  nukeHomeFeed: true,
                  homeRedirectTarget: val,
                  forceFollowingTab: val === 'following',
                })
              }}
              aria-label="Redirect destination"
              className="inline-destination-select"
            >
              <option value="profile">Profile</option>
              <option value="following">Following</option>
              <option value="bookmarks">Bookmarks</option>
              <option value="messages" disabled={blockMessages}>
                {blockMessages ? 'Messages (Blocked)' : 'Messages'}
              </option>
            </select>
          )}
          <Toggle
            label="Redirect Home"
            checked={redirectOn}
            disabled={disabled}
            activeColor={activeColor}
            onChange={(v) =>
              setX({
                nukeHomeFeed: v,
                forceFollowingTab: v && redirectTarget === 'following',
              })
            }
          />
        </div>
      </div>

      <Row
        label="Hide Messages"
        hint="Hide Messages nav & DM drawer, and redirect /messages"
        checked={blockMessages}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ blockMessages: v })}
      />
      <Row
        label="Hide Promoted Ads"
        hint="Remove promoted posts and ad cards from timelines"
        checked={state.x.nukePromoted}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukePromoted: v })}
      />
      <Row
        label="Hide Trends"
        hint="Remove What's happening and Trending sidebar"
        checked={state.x.nukeTrends}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeTrends: v })}
      />
      <Row
        label="Hide Who to Follow & Premium"
        hint="Remove account suggestions and Premium prompts"
        checked={state.x.nukeWhoToFollow}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeWhoToFollow: v })}
      />
      <Row
        label="Hide Explore"
        hint="Remove Explore navigation and redirect /explore"
        checked={state.x.nukeExplore}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeExplore: v })}
      />
      <Row
        label="Hide Grok"
        hint="Remove Grok navigation link and drawer"
        checked={state.x.nukeGrok}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeGrok: v })}
      />
      <Row
        label="Hide Engagement Counts"
        hint="Hide reply, repost, like, and view counts on posts"
        checked={state.x.nukeMetrics}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeMetrics: v })}
      />
      <Row
        label="Hide Notifications"
        hint="Remove Notifications tab from navigation"
        checked={state.x.nukeNotifications}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setX({ nukeNotifications: v })}
      />
      <Row
        label="Grayscale Mode"
        hint="Turn X completely black & white (Press 'G' to toggle)"
        checked={state.x.grayMode}
        disabled={false}
        activeColor={activeColor}
        isLast
        onChange={(v) => setX({ grayMode: v })}
      />
      <div style={{ height: '24px' }} />
    </div>
  )
}
