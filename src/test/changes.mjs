import test from 'node:test'
import assert from 'node:assert/strict'
import { gitChanges } from '../../frontend/changes.ts'

test('Collect Git changes across repositories', () => {
  const a = { commitId: 'aaa', paths: [{ file: 'doc', editType: 'delete' }] }
  const b = { commitId: 'bbb' }
  const { commits } = gitChanges({
    changeSets: [
      { kind: 'git', items: [a] },
      { kind: 'svn', items: [{}] },
      { kind: 'git', items: [b] },
    ],
  })
  assert.deepEqual(commits, [a, b])
})
test('Show checkout revision without a changelog', () => {
  const revision = { lastBuiltRevision: { SHA1: 'abc' } }
  assert.deepEqual(gitChanges({ changeSets: [], actions: [{}, revision, revision] }), {
    commits: [],
    revisions: 'abc',
  })
})
