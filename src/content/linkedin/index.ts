import { createPlatformRuntime } from '../shared/runtime'
import { syncLinkedInDom } from './dom'
import { handleLinkedInRedirect, setupLinkedInHomeInterceptor } from './redirect'
import { getActiveRules } from './rules'

export { handleLinkedInRedirect } from './redirect'

const runtime = createPlatformRuntime({
  label: 'LinkedIn',
  getRules: getActiveRules,
  getGrayMode: (s) => s.linkedin.grayMode,
  setGrayMode: (s, v) => {
    s.linkedin.grayMode = v
  },
  onApply: (state) => {
    syncLinkedInDom(state)
    handleLinkedInRedirect(state)
  },
  onMount: setupLinkedInHomeInterceptor,
})

void runtime.start()
