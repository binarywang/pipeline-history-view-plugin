import type { Stage } from './matrix.ts'

// Prefer a failed step, then the longest step. Keep execution order in the picker.
export function candidates(stage: Stage, steps: Stage[]) {
  return [...steps, stage].sort((a, b) => {
    if (a === b) return 0
    if (a === stage) return 1
    if (b === stage) return -1
    const failed = (s: Stage) => Number(['FAILED', 'FAILURE'].includes(s.status))
    return failed(b) - failed(a) || b.durationMillis - a.durationMillis
  })
}
