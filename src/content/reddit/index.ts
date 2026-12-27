import { createPlatformRuntime } from '../shared/runtime'
import { handleRedditRedirect, setupRedditHomeInterceptor } from './redirect'
import { getActiveRules } from './rules'

export { handleRedditRedirect } from './redirect'

const runtime = createPlatformRuntime({
  label: 'Reddit',
  getRules: getActiveRules,
  getGrayMode: (s) => s.reddit.grayMode,
  setGrayMode: (s, v) => {
    s.reddit.grayMode = v
  },
  onApply: (state) => {
    handleRedditRedirect(state)
  },
  onMount: setupRedditHomeInterceptor,
})

void runtime.start()
