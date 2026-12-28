import test from 'node:test'
import assert from 'node:assert/strict'
import { candidates } from '../../frontend/logs.ts'

test('Prefer failed and longer steps', () => {
  const stage = { id: '13', durationMillis: 9000 }
  const steps = [
    { id: '16', durationMillis: 1000 },
    { id: '21', durationMillis: 2000 },
    { id: '25', durationMillis: 3000 },
    { id: '32', durationMillis: 500, status: 'FAILED' },
  ]
  assert.deepEqual(
    candidates(stage, steps).map((s) => s.id),
    ['32', '25', '21', '16', '13'],
  )
  assert.equal(steps[0].id, '16')
  assert.deepEqual(candidates(stage, []), [stage])
})
