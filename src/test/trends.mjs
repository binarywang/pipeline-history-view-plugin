import test from 'node:test'
import assert from 'node:assert/strict'
import { trend } from '../../frontend/trends.ts'
import { hierarchy } from '../../frontend/matrix.ts'
import { layout } from '../../frontend/columns.ts'

const runs = [6, 5, 4, 3, 2, 1].map((number) => ({ number, result: 'SUCCESS', building: false }))
const stage = (name, seconds, children = [], kind = 'stage') => ({
  name,
  durationMillis: seconds * 1000,
  status: 'SUCCESS',
  children,
  kind,
})
const samples = (...seconds) => seconds.map((n) => stage('Test', n))

test('Compare a sustained change to earlier successful samples', () => {
  const stats = trend(samples(21, 20, 19, 11, 9, 10), runs)
  assert.equal(stats.baseline, 10000)
  assert.deepEqual(stats.change, { percent: 100, number: 4 })
  assert.deepEqual(trend(samples(10, 9, 11, 19, 21, 20), runs).change, { percent: -50, number: 4 })
  assert.equal(trend(samples(20, 10, 10, 10, 10, 10), runs).change, undefined)
  assert.equal(trend(samples(15, 15, 15, 5, 10, 15), runs).change, undefined)
  assert.equal(trend(samples(0.8, 0.8, 0.8, 0.1, 0.1, 0.1), runs).change, undefined)
})
test('Exclude missing, skipped, failed, active and invalid timings', () => {
  const cells = samples(1, 2, 3, 4, 5, 0)
  cells[0] = undefined
  cells[1].status = 'NOT_EXECUTED'
  cells[2].status = 'FAILURE'
  assert.deepEqual(
    trend(
      cells,
      runs.map((r) => ({ ...r, building: r.number === 3, result: r.number === 2 ? 'ABORTED' : r.result })),
    ).values,
    [],
  )
})
test('Keep nested duplicates separate across branches and expose hidden changes', () => {
  const tree = hierarchy(
    runs.map(({ number }) => {
      const branches = [
        stage('Linux', 30, [stage('Test', 5), stage('Test', number > 3 ? 20 : 10)], 'branch'),
        stage('Mac', 30, [stage('Test', 2)], 'branch'),
      ]
      return [stage('Checks', 35, number % 2 ? branches.reverse() : branches)]
    }),
  )
  const expanded = new Set()
  assert.equal(layout(tree, runs, expanded, false).leaves.length, 1)
  const changed = layout(tree, runs, expanded, true)
  assert.deepEqual(
    changed.leaves.map((l) => l.column.path),
    ['Checks / Linux / Test · 2'],
  )
  assert.equal(changed.levels.length, 3)
  expanded.add(tree[0].key)
  expanded.add(tree[0].children[0].key)
  const full = layout(tree, runs, expanded, false)
  assert.equal(full.levels[0][0].span, 5)
  assert.deepEqual(
    full.leaves.map((l) => l.column.title),
    ['Checks', 'Linux', 'Test', 'Test · 2', 'Mac'],
  )
})
