export interface Stage {
  id: string
  name: string
  status: string
  durationMillis: number
  kind?: 'stage' | 'branch'
  children?: Stage[]
}

export function matrix(rows: Stage[][]) {
  const columns = new Map<string, string>()
  const order: string[] = []
  const cells = rows.map((stages) => {
    const counts = new Map<string, number>()
    const row = new Map<string, Stage>()
    let cursor = 0
    for (const stage of stages) {
      const identity = JSON.stringify([stage.kind ?? 'stage', stage.name])
      const n = (counts.get(identity) ?? 0) + 1
      counts.set(identity, n)
      const key = JSON.stringify([identity, n])
      if (!columns.has(key)) {
        columns.set(key, n === 1 ? stage.name : stage.name + ' · ' + n)
        order.splice(cursor, 0, key)
      }
      cursor = order.indexOf(key) + 1
      row.set(key, stage)
    }
    return row
  })
  return {
    keys: order,
    headers: order.map((key) => columns.get(key)!),
    rows: cells.map((row) => order.map((key) => row.get(key))),
  }
}

export interface Column {
  key: string
  title: string
  path: string
  branch: boolean
  cells: (Stage | undefined)[]
  children: Column[]
}

// Align each sibling list independently so identical names in different branches never collide.
export function hierarchy(rows: Stage[][], parent = '', path = ''): Column[] {
  const grid = matrix(rows)
  return grid.headers.map((title, i) => {
    const key = parent + '/' + grid.keys[i]
    const cells = grid.rows.map((row) => row[i])
    const label = path ? path + ' / ' + title : title
    const children = cells.some((cell) => cell?.children?.length)
      ? hierarchy(
          cells.map((cell) => cell?.children ?? []),
          key,
          label,
        )
      : []
    return { key, title, path: label, branch: cells.some((cell) => cell?.kind === 'branch'), cells, children }
  })
}
