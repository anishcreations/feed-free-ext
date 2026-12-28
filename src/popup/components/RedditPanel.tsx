import type { CSSProperties } from 'react'
import { useStore } from '../store'
import { Row } from './Row'
import { Toggle } from './Toggle'

export function RedditPanel() {
  const state = useStore((s) => s.state)
  const setReddit = useStore((s) => s.setReddit)
  const disabled = !state.globalEnabled
  const activeColor = 'var(--reddit)'

  const redirectOn = state.reddit.nukeHomeFeed || state.reddit.redirectHomeToFollowing
  const redirectTarget = state.reddit.homeRedirectTarget || 'following'

  return (
    <div className="flex flex-col" style={{ '--panel-accent': activeColor } as CSSProperties}>
      <div
        onClick={() =>
          !disabled &&
          setReddit({
            nukeHomeFeed: !redirectOn,
            redirectHomeToFollowing: !redirectOn && redirectTarget === 'following',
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
            Automatically redirect away from Home feed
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
                const val = event.currentTarget.value as 'following' | 'profile' | 'saved'
                setReddit({
                  nukeHomeFeed: true,
                  homeRedirectTarget: val,
                  redirectHomeToFollowing: val === 'following',
                })
              }}
              aria-label="Redirect destination"
              className="inline-destination-select"
            >
              <option value="following">Following</option>
              <option value="profile">Profile</option>
              <option value="saved">Saved</option>
            </select>
          )}
          <Toggle
            label="Redirect Home"
            checked={redirectOn}
            disabled={disabled}
            activeColor={activeColor}
            onChange={(v) =>
              setReddit({
                nukeHomeFeed: v,
                redirectHomeToFollowing: v && redirectTarget === 'following',
              })
            }
          />
        </div>
      </div>

      <Row
        label="Hide Recommended Posts"
        hint="Remove suggested and unjoined community posts from your feed"
        checked={state.reddit.nukeRecommendedPosts}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeRecommendedPosts: v })}
      />
      <Row
        label="Hide Promoted Ads"
        hint="Remove sponsored and promoted ad cards"
        checked={state.reddit.nukePromoted}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukePromoted: v })}
      />
      <Row
        label="Hide Popular & Explore"
        hint="Remove Popular/All/Explore links and redirect away from them"
        checked={state.reddit.nukePopularAndAll}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukePopularAndAll: v })}
      />
      <Row
        label="Hide Games & App Posts"
        hint="Remove Reddit Games sidebar and interactive game posts"
        checked={state.reddit.nukeGames}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeGames: v })}
      />
      <Row
        label="Hide Right Sidebar"
        hint="Remove recent posts, popular communities, and right rail"
        checked={state.reddit.nukeSidebarRecs}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeSidebarRecs: v })}
      />
      <Row
        label="Hide Recent Communities"
        hint="Remove recently visited subreddits from left sidebar"
        checked={state.reddit.nukeRecentCommunities}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeRecentCommunities: v })}
      />
      <Row
        label="Hide Chat"
        hint="Remove Chat icon from the top bar"
        checked={state.reddit.nukeChat}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeChat: v })}
      />
      <Row
        label="Hide Comments"
        hint="Remove comment threads on post pages"
        checked={state.reddit.nukeComments}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeComments: v })}
      />
      <Row
        label="Hide Notifications"
        hint="Remove notifications bell from the top bar"
        checked={state.reddit.nukeNotifications}
        disabled={disabled}
        activeColor={activeColor}
        onChange={(v) => setReddit({ nukeNotifications: v })}
      />
      <Row
        label="Grayscale Mode"
        hint="Turn Reddit completely black & white (Press 'G' to toggle)"
        checked={state.reddit.grayMode}
        disabled={false}
        activeColor={activeColor}
        isLast
        onChange={(v) => setReddit({ grayMode: v })}
      />
      <div style={{ height: '24px' }} />
    </div>
  )
}
