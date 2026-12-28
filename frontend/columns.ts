import type { Column } from './matrix.ts'
import { trend } from './trends.ts'

export function layout(
  roots: Column[],
  runs: Parameters<typeof trend>[1],
  expanded: Set<string>,
  changedOnly: boolean,
) {
  const leaves: { column: Column; stats: ReturnType<typeof trend> }[] = []
  type Head = { column: Column; span: number; group: boolean; index: number }
  const levels: Head[][] = []
  function visit(column: Column, depth: number) {
    const stats = trend(column.cells, runs)
    const open = column.children.length > 0 && (changedOnly || expanded.has(column.key))
    const start = leaves.length
    const level = (levels[depth] ??= [])
    if (!changedOnly || stats.change) {
      leaves.push({ column, stats })
      const line = (levels[depth + Number(open)] ??= [])
      line.push({ column, span: 1, group: false, index: start })
    }
    if (open) {
      for (const child of column.children) visit(child, depth + 1)
      if (leaves.length > start)
        level.push({ column, span: leaves.length - start, group: true, index: start })
    }
  }
  for (const root of roots) visit(root, 0)
  return { levels: levels.filter((line) => line.length), leaves }
}
