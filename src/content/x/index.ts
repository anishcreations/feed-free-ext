import { createPlatformRuntime } from '../shared/runtime'
import {
  enforceFollowingTab,
  handleXRedirect,
  resetFollowingSwitchTracking,
  setupXHomeInterceptor,
} from './redirect'
import { getActiveRules } from './rules'

export { handleXRedirect } from './redirect'

const runtime = createPlatformRuntime({
  label: 'X',
  getRules: getActiveRules,
  getGrayMode: (s) => s.x.grayMode,
  setGrayMode: (s, v) => {
    s.x.grayMode = v
  },
  onApply: (state) => {
    if (!handleXRedirect(state)) {
      enforceFollowingTab(state)
    }
  },
  onNavigate: resetFollowingSwitchTracking,
  onMount: setupXHomeInterceptor,
})

void runtime.start()
