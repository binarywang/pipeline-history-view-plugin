import type { Stage } from './matrix.ts'

type Sample = { number: number; ms: number }
function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2
}

// Input is newest first. Only comparable, completed successes contribute.
export function trend(
  cells: (Stage | undefined)[],
  runs: { number: number; result: string | null; building: boolean }[],
) {
  const samples: Sample[] = []
  for (let i = cells.length - 1; i >= 0; --i) {
    const stage = cells[i],
      run = runs[i]
    if (
      !run.building &&
      run.result === 'SUCCESS' &&
      stage?.status === 'SUCCESS' &&
      Number.isFinite(stage.durationMillis) &&
      stage.durationMillis > 0
    ) {
      samples.push({ number: run.number, ms: stage.durationMillis })
    }
  }
  const values = samples.map((s) => s.ms)
  const baseline = values.length >= 3 ? median(values) : undefined
  // Find a sustained shift ending at the newest sample, against the preceding history.
  for (let i = 3; i <= values.length - 3; i++) {
    const prior = values.slice(0, i)
    const before = median(prior)
    const noise = median(prior.map((ms) => Math.abs(ms - before)))
    const threshold = Math.max(1000, before * 0.2, 3 * noise)
    const recent = values.slice(i)
    const direction = Math.sign(recent[0] - before)
    if (recent.every((ms) => direction * (ms - before) >= threshold)) {
      const percent = Math.round(100 * (median(recent) / before - 1))
      return { values, baseline: before, change: { percent, number: samples[i].number } }
    }
  }
  return { values, baseline }
}
