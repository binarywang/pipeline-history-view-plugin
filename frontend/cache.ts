import type { Stage } from './matrix.ts'

interface Build {
  number: number
  result: string | null
  building: boolean
}

// Keep only the visible page. A manual refresh always re-reads Jenkins.
export class StageCache {
  private entries = new Map<number, { result: string; stages: Stage[] }>()

  retain(page: Build[]) {
    const visible = new Set(page.map((run) => run.number))
    for (const key of this.entries.keys()) {
      if (!visible.has(key)) this.entries.delete(key)
    }
  }

  async read(run: Build, fetchStages: () => Promise<Stage[]>, signal: AbortSignal) {
    const saved = this.entries.get(run.number)
    if (!run.building && saved && saved.result === run.result) return saved.stages
    this.entries.delete(run.number)
    const stages = await fetchStages()
    if (!signal.aborted && !run.building && run.result && stages.length) {
      this.entries.set(run.number, { result: run.result, stages })
    }
    return stages
  }
}
