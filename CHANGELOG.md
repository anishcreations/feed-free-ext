# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
*(follows semantic versioning from v1.3.0 onwards)*

---

## [v1.9.0] - 2026-12-28

### Added
- **X (Twitter) Support**: Unified `Redirect Home` selector (**Profile**, **Following**, **Bookmarks**, or **Messages**), Hide Messages (with `/messages` redirect & conflict fallback to Profile), Hide Promoted Ads, Hide Trends, Hide Who to Follow & Premium, Hide Explore (with redirect), Hide Grok, Hide Engagement Counts, Hide Notifications, and independent Grayscale Mode (`'G'`).
- **LinkedIn Support**: Unified `Redirect Home` selector (**Jobs**, **Messaging**, **Profile**, **My Network**, or **Hide Only**), resilient Ember + obfuscated React/SDUI selectors (`aria-label`, `data-view-name`, `data-testid`), DOM markers + `MutationObserver` for Hide Promoted & Suggested, Hide News & Puzzles, Hide Right Sidebar & Ads, Hide Profile Suggestions ("People you may know", "More profiles for you", "People also viewed"), and Hide Floating Messaging Dock, plus Hide Notifications, Hide Reaction Counts, and independent Grayscale Mode (`'G'`).
- **Reddit Support**: Unified `Redirect Home` selector (**Following** `/?feed=following`, **Profile**, or **Saved**) + Home/logo click interception, keeps specific subreddits and posts readable, Hide Recommended Posts, Hide Promoted Ads, Hide Popular & Explore (with redirect), Hide Games & App Posts, Hide Right Sidebar, Hide Recent Communities, Hide Chat, Hide Comments, Hide Notifications, and independent Grayscale Mode (`'G'`), including `sh.reddit.com`.
- **YouTube Redirect Home to Subscriptions**: Automatically redirect `youtube.com/` directly to `/feed/subscriptions` without displaying the recommended home feed. Intercepts both direct visits and clicks on the YouTube top-left logo, preserving modifier-key clicks (Ctrl/Cmd/Shift) for opening tabs.
- **Clean Player Sizing & Native On-Player Button**:
  - Added size presets under Clean Player: **Default (1120px)**, **Wide (1440px)**, **Full Width**, and **Custom Width** with a numeric pixel input in the popup.
  - Injected an on-player button into YouTube's native control bar (`.ytp-right-controls` beside Theater and Fullscreen buttons) that cycles through presets on single-click with visual feedback and status toast notifications.
- **Expanded Unit Test Suite**: Added unit/DOM coverage across all 5 platforms, anti-flicker hostname/redirect logic, serialized popup store writes, and `PopupApp` end-to-end interactions (`166` tests across `13` files).

### Fixed
- **YouTube Shadow DOM & Music Overlay**: Allow `injectShadowStyles` to clean up injected shadow styles when Master Switch is turned off while keeping Audio Only Mode active independently; fix `#ff-music-toggle-btn` hover/active transform origin; reset Shorts search notification toast state when leaving `/results` or disabling the toggle.
- **Instagram & LinkedIn Detection**: Broadened Instagram Floating Messages `"Messages"` / `"Direct"` launcher detection with an 85% viewport height cap; added LinkedIn curly-apostrophe (`Today’s puzzles`), right-rail column, and fixed messaging dock detection.
- **Popup Store & Polish**: Serialized `chrome.storage.local.set` writes via FIFO `writeQueue` in the Zustand store to prevent race conditions on rapid toggles; smoothed Clean Player Custom Width input editing (clamping on blur); dynamically reflected `Saved` vs `Profile` in Instagram's Redirect Home conflict hint; refined 5-platform picker icons and dark-mode contrast.
- **Storage Migration**: Compare migration versions numerically and guard fallback `storage.local.set` calls against invalidated extension contexts.

### Changed
- **Code Streamlining**: Extracted shared `createPlatformRuntime()`, `isUserTyping()`, `showFeedFreeToast()` (fixing rapid-toast timer cleanup and transparent-background contrast), `canRedirectSafely()` redirect-loop guard, `setupStateMessageListener()`, and `antiflicker-logic.ts`; added `popstate`/`hashchange` listeners to `DOMPatron`; removed empty legacy `src/platforms/` and `src/shared/` directories; extended `antiflicker.ts`, popup platform picker, and platform-specific Reset to all 5 platforms.

## [v1.8.1] - 2026-10-05

### Fixed
- Hide Instagram dashboard and notification controls using app routes and supported translated labels. Recognize Afrikaans `Professionele beheerpaneel` links targeting `#`, nested controls, and profile banners with subtitles.
- Preserve profile containers, neighboring actions, external links, and post/dialog like buttons when hiding navigation controls.
- Restore original inline display values and priorities, including controls detached by rerenders or changed by Instagram while hidden.
- Recheck dynamic text, routes, and accessible labels using the latest settings. Keep redirects active on `/accounts/activity/` and recognized dashboard/insights routes.
- Hide the entire DM Notes carousel, including music tiles, avatars, and its arrow, instead of leaving the row visible after hiding note bubbles. Scope the extra rule to DM routes and restore the original layout when disabled.

### Changed
- Consolidate navigation hiding and restoration, remove unused exports and broad CSS fallbacks, and organize regression fixtures without adding runtime dependencies.
- Extend DOM and Chromium checks for translated controls, dynamic updates, setting changes, and restoration.

### Validation
- 93 unit/DOM tests, 10 Chromium fixture tests, TypeScript checking, and Chrome/Firefox production builds passed.
- The Notes selector matches exactly the outer row in the supplied DOM excerpt. Regression fixtures use a reduced version with synthetic names and images; live Notes behavior remains unverified.
- A separate packaged-Chrome smoke check exercised startup and real extension-storage updates on a synthetic page. Live Firefox inspection observed Afrikaans dashboard hiding after an add-on reload and restoration after refreshing with hiding disabled. Other live language/layout combinations remain unverified.

## [v1.8.0] - 2026-10-05

### Added
- **Updated & Unified Home Redirect Destination**: Choose your landing destination directly from a sleek inline selector (Following, DMs, Profile, or Saved) positioned directly beside the toggle switch in the Redirect Home row, merging the previous standalone Following Feed toggle into a unified control.
- **Hide Floating Messages**: An Instagram option that hides the floating launcher while keeping sidebar navigation and the inbox accessible. Hide DMs forces the child on and disables its switch; turning the parent off restores the saved standalone preference.
- Automated browser testing with Playwright and a dedicated Vite fixture server. `npm test` runs the Vitest unit/DOM suite followed by Chromium fixture checks; `test:unit` and `test:browser` run each suite separately.
- Instagram redirect regression tests for localized navigation without a readable login cookie, DM redirect conflicts, late profile links, signed-out pages, external links, and insufficient navigation evidence.
- Browser checks for floating launcher detection/restoration, launchers added after loading, home/search DOM visibility during navigation, and native ResizeObserver cleanup. The existing YouTube and Instagram HTML layout fixtures now run automatically.

### Fixed
- **Language-independent Instagram navigation detection**: Replace English SVG icon-label checks with app routes and navigation structure when detecting the logged-in state. Redirects can work with translated interfaces even without a readable login cookie. Exclude account login pages, login prompts, and public post links from this fallback.
- Fix popup dropdown select menu appearing light/white in dark mode by enforcing `color-scheme: dark` across root, popup shell, and select options.
- Restore default settings when extension storage is cleared, preventing mounted popup controls from receiving undefined state.

### Changed
- Replace static Instagram popup markup tests with mounted React/Zustand interactions, including nested controls, disabled switches, persisted settings, broadcasts at the mocked API boundary, and storage-clear recovery.
- Strengthen storage tests with copied values, migration checks, event filtering, unsubscribe checks, and simulated write failures. Add stylesheet-injection and MutationObserver tests, and remove misleading route stubs and implementation-only checks.
- Separate Instagram redirect handling from the content-script entry point so tests execute the same handler used at runtime.
- Reorganize README features and swap roadmap priorities: **Phase 2 is The Lock**; **Phase 3 is the Unified Unbiased Engine**. Update technical documentation and the privacy roadmap reference.

### Validation
- 58 unit/DOM tests and 6 Chromium browser tests passed, along with TypeScript checking and Chrome/Firefox production builds.
- Chrome APIs and navigation boundaries are mocked; browser fixtures use synthetic markup. These checks do not establish live-site compatibility, real messaging delivery, or complete feature coverage.

## [v1.7.0] - 2026-10-04

### Added
- **Allow Search**: An optional child setting under Instagram's **Hide Explore**. Enable it to keep the combined Explore/Search entry available while hiding recommended posts. Search results, hashtag pages, and location pages remain accessible. Off by default; Hide Explore alone removes the navigation entry and redirects away from Explore pages.
- Regression tests for Explore modes, route changes, settings persistence, and popup controls, plus a browser fixture checking feed geometry and search visibility.

### Fixed
- Keep hidden Explore tiles in the layout so hiding them does not pull the infinite-scroll loader upward. Hide recommendation loading indicators while preserving search and post-dialog loading UI.
- Apply route-scoped Instagram rules from first paint so Explore hiding preserves search controls.

### Changed
- Updated the README Chrome Web Store badge to `v1.6.1` and documented the new Instagram search option.

## [v1.6.1] - 2026-09-27

### Fixed
- Removed a global spacing reset that overrode utility spacing, including padding around the blur-strength slider.
- Refresh scroll indicators when settings expand or collapse and after the popup finishes loading.
- Detect supported platforms by their hostname rather than matching text anywhere in the URL.
- Clean up the popup storage listener on unmount and ignore stale initialization results after cleanup.

### Changed
- Removed unused popup styles, animation rules, and theme variables left over from the previous layout.
- Removed a redundant disabled-opacity utility so setting rows use one opacity rule.

## [v1.6.0] - 2026-09-27
**Focus:** Clean, minimal aesthetics and sustainable, distraction-free UI/UX.

### Added
- **Inline DM Conflict Dropdown**: Replaced the bulky dual-button conflict card with a clean, inline "Redirect instead to" dropdown selector (Profile / Saved) when both Instagram DM options are enabled. The dropdown smoothly inherits the global Feed Free toggle state and persists user selection.
- **Automated Popup Tests**: Added automated unit tests (`tests/popup.test.tsx`) verifying Instagram DM conflict dropdown rendering, global enable/disable states, and rendering of the saved destination selection.

### Changed
- **Reset Presentation**: Updated the existing platform-specific reset control with explicit "Reset YouTube" / "Reset Instagram" labels and pulse feedback. Reset continues to affect only the detected or manually selected platform.
- **Minimalist Popup Redesign**: Overhauled the popup UI for a sleeker, lighter footprint—removing bulky borders and containers while preserving the clean branded identity ("FF — UF" wordmark, title, and extension logo).
- **Integrated Master Toggle**: Redesigned the master "Feed Free" toggle into a compact pill switch featuring clear internal "ON" / "OFF" status indicators and smooth sliding thumb transitions.
- **Fixed-Column Settings Alignment**: Re-engineered setting rows with CSS Grid for rock-solid vertical switch alignment, reduced switch dimensions (30×16px), and refined typography with comfortable line height and breathing room.
- **Nested Option Layout**: Streamlined indented child options (such as *Hide Search Shorts*, *Keep Playlist Below Player*, and *Hide Stories Everywhere*) by removing heavy vertical left border rules while keeping row dividers full-width.
- **Animated Scroll Cue**: Replaced the single chevron with a smooth, bouncing double-chevron scroll indicator paired with top and bottom edge gradient fades.
- **Header & Platform Controls**: Refined the theme switcher and platform picker into accessible icon buttons with keyboard focus rings (`:focus-visible`), outside-click handling, and `Escape` key dismissal.
- **Streamlined Footer**: Replaced the mail envelope icon with a semantic "Feedback" link while retaining the centered support heart and changelog version link.
- **Polished Unsupported Site Screen**: Almost similar but tiny refreshed the "Oops!" screen with cleaner spacing, divider, and branded site indicators for YouTube and Instagram.

## [v1.5.0] - 2026-09-20

### Added
- **Clean Player**: A centered, responsive YouTube player with a 1120px maximum width, viewport-height limit, comfortable margins, and rounded corners, including in narrow desktop windows. Removes watch-page sidebar distractions while preserving native theater, fullscreen, and miniplayer sizing.
- **Keep Playlist Below Player**: A child option under Clean Player to keep the active playlist beneath the video or hide it for a single-player view.
- **Blur Thumbnails**: Optional blur for video thumbnails and preview media, keeping titles, avatars, and playback clear. A slider beneath the enabled toggle adjusts and remembers strength from 1–24px (default 12px).
- **Regression Tests**: Added automated tests for YouTube feature combinations, navigation hiding rules, settings migration, and blur-strength persistence, plus a browser fixture for responsive player layout checks.

### Changed
- Replaced **Hide Entire Sidebar** with **Clean Player**, migrating saved preferences and preserving hidden playlists. Clean Player and thumbnail blur remain off by default for new installations.
- Updated `.gitignore` to exclude generated caches, coverage reports, and TypeScript build metadata while retaining test source files.

### Fixed
- **Home Feed Navigation Flash**: Keep the outgoing homepage feed hidden while navigating to playlists, Watch Later, search, and other pages, without hiding destination content.
- **Settings Persistence**: Record the current settings version and avoid rewriting unchanged preferences on every polling cycle.

## [v1.4.1] - 2026-07-30

### Fixed
- **Search Shorts Toast Notification**: Wired `checkAndShowShortsSearchNotification` into YouTube's background heartbeat loop to reliably trigger auto-dismissing toast notifications when search page Shorts shelves are hidden.

### Updated
- **README Store Badges & Screenshots**: Updated store badges to curved flat style with active store versions (`v1.4.0` Firefox live / `v1.4.1` Chrome), added smooth rounded borders to README screenshots(new assets), and other minor updates.

## [v1.4.0] - 2026-07-30

### Added
- **Grayscale Shortcut ('G')**: Added `'G'` keyboard shortcut on both YouTube and Instagram to toggle Grayscale Mode dynamically with toast notification feedback.
- **Floating Glassmorphic Scrollbar**: Redesigned the popup scrollbar to be an ultra-subtle, floating glass pill with translucent opacity and smooth hover transitions.

### Changed
- **Independent Audio & Grayscale Modes**: Audio Only Mode (YouTube) and Grayscale Mode (YouTube & Instagram) now run independently of the global Feed Free toggle, allowing them to stay active or be toggled via keyboard shortcuts anytime.

## [v1.3.1] - 2026-07-30

### Changed
- **Rollback Mobile Support & Phone UI Matching**: Reverted mobile/phone specific layout adjustments and wildcard matching rules, restricting extension URL matching back to desktop-only domains (`https://www.youtube.com/*`, `https://youtube.com/*`, `https://www.instagram.com/*`, `https://instagram.com/*`).

## [v1.3.0] - 2026-07-18

> [!WARNING]
> Mobile support for Firefox Android is in an initial, experimental testing phase. Some features may not function fully on mobile and are subject to further testing and changes.

### Added
- **Initial Mobile Support (Firefox Android Add-on)**: Added initial, basic mobile layout support and adjustments specifically for Firefox Android (experimental).
- **YouTube Mobile Selectors**: Added and qualified selectors for mobile recommendations, comments, and Shorts.
- **Instagram Mobile Selectors**: Added selectors to collapse bottom nav bar spacing for hidden items.

### Changed
- **Touch-Isolated Mobile Overrides**: Isolated mobile popup dimensions to touch-only screen media queries (`hover: none`) to prevent modifying desktop layout.

### Fixed
- **Instagram Reels Viewer Hiding**: Removed generated class selectors that broke profile Reels viewing when comments/likes were hidden.
- **Firefox Layout Squeezing**: Added `scrollbar-width: thin` to keep Firefox layout consistent with Chrome scrollbar sizing.
- **Desktop Popup Sizing**: Restored and protected original desktop styling.

## [v1.2.7] - 2026-07-15

### Changed
- **Reset Options Scope**: Restructured the Reset button behavior so that clicking it resets options only for the currently active platform (YouTube or Instagram) rather than wiping all extension settings.
- **Reset Button on Unsupported Pages**: The Reset button is now rendered but disabled (with reduced opacity and helper tooltips) when browsing unsupported websites ("Oops" view) instead of being hidden.
- **Footer Layout & Icons**: Centered the bottom support heart icon absolutely to guarantee precise horizontal alignment, and updated the contact/feedback icon to a standard envelope design.

## [v1.2.6] - 2026-06-30

### Added
- **Light/Dark Theme Toggle**: Added a header button to switch between dark and light appearance modes with full theme-aware styling.
- **Auto Site Detection & Selector**: Introduced smart platform detection and a header-based dropdown menu to choose between sites manually.
- **Unsupported Site Message**: Added a centered, snug warning card ("Oops!") shown dynamically when visiting unsupported websites.
- **Scroll UX Indicator**: Introduced top and bottom gradient fade masks with a bouncing scroll arrow to signal scrollable options.
- **Audio Only Mode Keyboard Shortcut**: Added key shortcut `'A'` on YouTube to toggle Audio Only Mode dynamically back and forth (active only when not typing in text fields).
- **Reset Button Spin Animation**: Added an interactive spin animation to the Reset icon when clicked to provide responsive visual feedback.

### Changed
- **Controls Layout**: Shifted the Reset button from the header to the controls row below, placing it side-by-side with the global Feed Free Toggle in a balanced layout (with a keyboard shortcut hint added under settings).
- Patched version to `v1.2.6` across all manifests and documentation.

## [v1.2.5] - 2026-06-28

### Added
- **YouTube Hide Search Shorts**: Added a dedicated "Hide Search Shorts" option to hide Shorts shelf carousels and lockup results completely from search pages, removing blank spacing and metadata (like views/menus) entirely.
- **YouTube Search Notification**: Displays a sleek, premium, auto-dismissing toast at the top-center of the page (below the search bar) when searching on YouTube and some Shorts results are hidden, letting the user know they can disable the "Hide Search Shorts" feature to view them.
- **Instagram DM Buttons**: Hides the *navigation/header Direct Messages button/icon, the floating "Messages" pill button at the bottom right corner, and their unread notification badges* when the "Hide DMs" option is enabled.
- **Instagram Notification Tooltips**: Hides the floating notification summary tooltips (popups showing likes, comments, and follow updates) when "Hide Notifications" is enabled.

### Fixed
- **YouTube Search Shorts**: Fixed search results layout showing empty spacings, views counts, and 3-dot menus for hidden Shorts by hiding the entire video renderer containers completely on search pages.

### Changed
- **YouTube settings**: Renamed **"Music Mode"** to **"Audio Only Mode"** (and its visualizer to **"Audio Only Overlay"**) to better reflect its versatility for podcasts, video essays, and lectures as well as music.
- **YouTube Audio Only Mode**: Moved the default in-player toggle button to the upper top-right corner (`top: 4%`, `right: 4%`) and dramatically optimized dragging responsiveness, eliminating the 1-frame latency lag.
- **Instagram Popup Panel**: Merged the "Hide Likes" toggle into the "Hide Comments" toggle, renaming it to "Hide Comments & Likes Count" to provide a cleaner and more streamlined user interface.
- Patched version to `v1.2.5` across all manifests and documentation.


## [v1.2.4] - 2026-06-24

### Fixed
- **YouTube Performance**: Fixed Shorts scrolling lag and hover playback loops by optimizing MutationObservers and DOM queries.
- **Instagram Comments**: Kept comment bubble icons visible for layout balance while hiding lists, textareas, and counts.
- **Instagram Likes**: Fully separated likes and comments count selectors using precise parent-container qualifiers to prevent feature overlap.

### Changed
- **Store Badges**: Aligned and centered badges side-by-side in README.md.
- Patched version to `v1.2.4` across all manifests and documentation.


## [v1.2.3] - 2026-06-13

### Added
- **YouTube Controls**:
  - **Hide Notifications**: Added a new option to hide the notifications bell icon and activity links from the top bar and sidebar navigation.
  - **Dynamic Music Mode**: Made the "Music Mode" floating toggle button fully **draggable** anywhere within the YouTube video player UI! Its position is cleanly saved and remembered across sessions.

### Fixed
- **Music Toggle Z-Index**: Elevated the z-index of the music mode toggle button (`999999`) to ensure it stays clickable and isn't overridden by native video player controls (particularly the native 'info - **i**' button).
- **Music Toggle UI Glitches**: Prevented the toggle button's text from wrapping to the next line when dragged to the right edge of the player.
- **Accessibility Improvements**: Added dynamic `aria-label` attributes and keyboard `:focus-visible` outlines to the music mode UI buttons.

### Changed
- Patched version to `v1.2.3` across all manifests and documentation.

## [v1.2.2] - 2026-06-11

### Changed
- Tweaked z-index of YouTube visualizer overlay and floating toggle button to 2000.
- Polished the "Hide Comments" option description in the Instagram popup.
- Updated README **Get it on** badges to reflect live approved store version v1.2.1 (from v1.1.0)

### Fixed
- Fixed Instagram Hide Likes not functioning and Comments over functioning.
- Fixed YouTube Music Mode overlay blocking native player controls by making the overlay wrapper transparent.
- Fixed the "Switch to Video" overlay button click responsiveness issues.

## [v1.2.1] - 2026-06-10

### Added
- **Instagram Controls**:
  - **Hide Professional Dashboard**: Added option to hide the "Professional Dashboard" sidebar link and icon on business/creator accounts using case-insensitive matches for the URL path and accessibility labels.
- **Documentation**: Added live Chrome Web Store (`v1.1.0`) and Firefox Add-ons (`v1.1.0`) badges to the README.

### Changed
- **Popup Footer**: Removed the personal website shortcut link from the popup interface.
- **Documentation**: Updated the project screenshots (`assets/youtube.png` and `assets/instagram.png`).

### Fixed
- **YouTube End-Screens Toggle**: Fixed a bug where YouTube end screen suggestions and overlay elements remained hidden after toggling the option off. Added style clearing to reset display overrides.
- **YouTube Report History Sidebar Divider**: Fixed an issue where hiding "Report history" left an extra visual separator line above the guide footer. Now hides adjacent divider elements dynamically.


## [v1.2.0] - 2026-06-09

### Added
- **Global Grayscale Mode**: Dynamic filter settings mapping `grayscale(100%)` to the root `html` element on both YouTube and Instagram to eliminate bright colors and reduce addictive scrolling without layout shifts.
- **YouTube Controls**:
  - **Hide Entire Sidebar**: Option to completely hide the sidebar on the video watch page, auto-stretching the player container symmetrically.
  - **Hide End Screens**: Removes video card overlays, autoplay suggestions, and modern fullscreen or suggestion videowalls at the end of videos, utilizing a recursive shadow root MutationObserver for style preservation across video load resets.
  - **Hide Subscriptions**: Hides subscription feed contents on `/feed/subscriptions` and guide links/sidebar entries.
  - **Hide Explore**: Hides the entire "Explore" link and section from the guide/sidebar.
  - **Hide Report History**: Hides the "Report history" link from the guide/sidebar using robust wildcard href matching.
  - **Hide More from YouTube**: Hides the "More from YouTube" category sections from the guide/sidebar.
  - **Hide Shorts Everywhere**: Option to completely hide the Shorts tab and video thumbnails from channel pages, locking the parent "Hide Shorts" toggle.
- **Instagram Controls**:
  - **Hide Stories (Home)**: Option to remove the top stories tray from the home feed.
  - **Hide Stories Everywhere**: Option to completely hide the stories tray, highlights, and story rings (plus auto-redirect from `/stories/`), locking the "Hide Stories (Home)" option to active/disabled.
  - **Square Profile Photos**: Renders profile pictures/avatars, highlights, story rings, and story tray borders as soft squares cleanly scoped to prevent other elements from distorting.
  - **Hide Notes**: Hides status note bubbles from profile pictures and inbox lists.
  - **Hide Likes**: Scopes metrics hiding specifically to likes counts on posts, reels, hover cards, and profile follower counts.
  - **Hide Comments**: Unified comments hiding toggle that hides comment counts, comment icons, comment list lines, and comment textareas/inputs while preserving the post author's original caption.
  - **Instagram Comments Restoration**: Hidden comments are tagged with `data-ff-comment-hidden` attributes, enabling instant restoration of comments when the feature is disabled without page reloads.
  - **Hide Notifications**: Hides the notifications/activity tab from the sidebar.
- **Music Visualizer Pause state Synchronization**: Wave-bar animation automatically halts when the active YouTube video element is paused or ended.
- **Support & Feedback Channel**: Prefilled support `mailto` link added directly inside the popup footer and README, automatically formatting standard extension subject tags.
- **Clickable Security Shield**: Quick shortcut links added directly on the privacy status shield to visit the public source code repository.

### Changed
- **Instagram Reels Navigation Hiding**: Scopes the Reels sidebar/navigation hiding rule to target only items outside of the `<main>` container (using `:not(main a)`). This ensures the Reels tab and grid on user profile pages remain visible and accessible while hiding it from the navigation menus.

### Fixed
- **YouTube Profile Page Videos Hiding**: Scoped homepage nuke selectors strictly to `page-subtype="home"` and homepage root paths, resolving a bug where video grid lists on user profile and channel pages were hidden when "Hide Home Feed" was enabled.
- **YouTube Shorts in Playlists/Channels**: Corrected shorts rules to ignore videos listed inside playlist containers and channel pages, resolving a bug where enabling "Hide Shorts" would incorrectly block Shorts from rendering inside playlists.
- **Instagram Saved Section Posts/Reels**: Scoped main feed hiding rules strictly to homepage root paths, allowing saved posts and reels to render successfully.
- **Instagram Profile/Details Navigation**: Refined reels and explore links selectors to ignore page body frames (`main`), resolving navigation glitches when view items were selected.

### Acknowledgements
- Inspiration [IG Plus Extension](https://github.com/ptjaworski/igplus-extension) for Instagram architecture.


---

## [v1.1.0] - 2026-06-07

### Added
- **In-Player Overlay Options**: A customizable sub-setting to choose between a pure black screen or a black screen with a notice overlay showing text ("Music Only Mode Active") and an easy `"Switch to Video"` button.
- **Floating Player Toggle Button**: Sleek semi-transparent control pill ("🎵 Music Mode") positioned at the top-right of the YouTube player that appears on hover, permitting instant control right from the player interface.
- **Ko-fi Support**: Icon added at the footer 
- **Updated Documentation**: Added a detailed `PRIVACY.md` policy file and updated `README.md` with popup screenshots and a styled changelog reference.

### Changed
- **Footer UI Spacing**: Distributed all footer links (Security Status, Ko-fi Support, Developer Site, and Version Tag) evenly across the width of the popup.
- **Global Project Version Bump**: Upgraded extension version from `1.0.0` to `1.1.0` across all metadata manifests, packages, files, and popup UI layers.

---

## [v1.0.0] - 2026-06-06

### Added
- **Initial Release** of the Feed Free - Unbiased Feed(FF - UF) extension, focusing on Feed-Free for phase 1 (v1)
- **YouTube Algorithmic De-cluttering**: Toggles to hide the main homepage recommendation grid, sidebar suggested videos panel, YouTube Shorts shelves, and comments section.
- **Instagram Feed Controls**: Switches to hide the main explore feed, direct messages view, Reels panel, and force chronological Following feed routing.
- **Real-Time Extension Sync**: State broadcast syncing configuration switches instantly across all open browser tabs.
- **Anti-Flicker Injection**: Synchronous pre-render styles loaded at `document_start` preventing layout shifts before filter script executes.
- **Master Global Toggle**: Universal toggle to pause/play blocking across the extension.
