export interface Stage {
  id: string
  name: string
  status: string
  durationMillis: number
}

export function matrix(rows: Stage[][]) {
  const columns = new Map<string, string>()
  const order: string[] = []
  const cells = rows.map((stages) => {
    const counts = new Map<string, number>()
    const row = new Map<string, Stage>()
    let cursor = 0
    for (const stage of stages) {
      const n = (counts.get(stage.name) ?? 0) + 1
      counts.set(stage.name, n)
      const key = JSON.stringify([stage.name, n])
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
    headers: order.map((key) => columns.get(key)!),
    rows: cells.map((row) => order.map((key) => row.get(key))),
  }
}
