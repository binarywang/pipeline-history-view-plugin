import test from 'node:test'
import assert from 'node:assert/strict'
import { StageCache } from '../../frontend/cache.ts'

test('Reuse completed builds only on the current page', async () => {
  const cache = new StageCache()
  const run = { number: 1, building: false, result: 'SUCCESS' }
  let calls = 0
  const read = () => cache.read(run, async () => [++calls], new AbortController().signal)
  assert.deepEqual(await read(), [1])
  cache.retain([run])
  assert.deepEqual(await read(), [1])
  run.building = true
  assert.deepEqual(await read(), [2])
  assert.deepEqual(await read(), [3])
  run.building = false
  assert.deepEqual(await read(), [4])
  cache.retain([])
  assert.deepEqual(await read(), [5])
})
