import test from 'node:test'
import assert from 'node:assert/strict'
import { matrix } from '../../frontend/matrix.ts'

const stages = (names) => names.split('').map((name, id) => ({ name, id }))
test('Keep history across partial and aborted runs', () => {
  const result = matrix(['ABCDEFG', 'ABFG', 'ABCDEFG', 'ABC', 'AXCDEFG', ''].map(stages))
  assert.deepEqual(result.headers, [...'AXBCDEFG'])
  assert.deepEqual(
    result.rows.map((row) => row.map((s) => s?.name ?? '-').join('')),
    ['A-BCDEFG', 'A-B---FG', 'A-BCDEFG', 'A-BC----', 'AX-CDEFG', '--------'],
  )
})
test('Preserve repeated stage names after reordering', () => {
  const result = matrix(['ABA', 'BAA'].map(stages))
  assert.deepEqual(
    result.rows[1].map((s) => s.id),
    [1, 0, 2],
  )
})
